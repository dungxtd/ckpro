//! The exam catalog and drawing an attempt's questions and clusters.

use super::history::HistoryEntry;
use super::{ExamSummary, Exams};
use crate::error::{AppError, AppResult};
use crate::lab::load::LoadedPack;
use crate::lab::model::{Duration, Exam, Question};
use crate::lab::render;
use rand::seq::SliceRandom;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};

/// The exam id a practice set's attempts are kept under (it is in no pack)
pub const SET_ID: &str = "set";

/// One of an exam's questions, as its page lists them
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type)]
pub struct ExamQuestion {
    pub id: String,
    pub title: String,
    /// Its curriculum domain in the exam's certification
    pub domain: String,
    /// That domain's name, as the curriculum writes it
    pub domain_title: String,
    /// Suggested time, minutes
    pub minutes: u32,
    /// The cluster it is solved in
    pub cluster: String,
}

impl Exams {
    pub fn catalog(&self) -> Vec<ExamSummary> {
        catalog(&self.pack(), &self.store.footprint().unwrap_or_default())
    }

    /// What a practice set of `question_ids` of `exam_id` needs before it
    /// starts: the memory it cannot run without (MB) and its clusters
    pub fn set_needs(&self, exam_id: &str, question_ids: &[String]) -> AppResult<(u32, Vec<String>)> {
        let pack = self.pack();
        let exam = practice_set(&pack, exam_id, question_ids)?;
        let topology = worst_topology(&pack, &exam);
        let footprint = self.store.footprint().unwrap_or_default();
        Ok((crate::runtime::preflight::exam_minimum_mb(&topology, &footprint), topology.into_keys().collect()))
    }

    /// The certification's allowed docs plus the tasks' own references
    pub(super) fn allowed_docs(&self, certification: &str, questions: &[(String, Question)]) -> Vec<String> {
        let pack = self.pack();
        let mut allowed = pack.pack.certifications.get(certification).map(|c| c.resources.clone()).unwrap_or_default();
        allowed.extend(questions.iter().flat_map(|(_, q)| q.references.iter().cloned()));
        // In order, each once (the same reference can come from several tasks)
        let mut seen = std::collections::HashSet::new();
        allowed.retain(|url| seen.insert(url.clone()));
        allowed
    }

    pub(super) fn draw(&self, exam: &Exam) -> Vec<(String, Question)> {
        let pack = self.pack();
        let mut ids = exam.questions.clone();
        if let Some(draw) = &exam.random {
            let cert = &pack.pack.certifications[&exam.certification];
            let weights = draw.weights.as_ref().unwrap_or(&cert.domains);
            let mut rng = rand::rng();
            let seen = seen_questions(&self.history());
            let mut drawn = Vec::new();
            for (domain, count) in allocate(draw.count, weights) {
                let mut pool: Vec<&String> = pack
                    .questions
                    .iter()
                    .filter(|(id, q)| {
                        q.value.certifications.get(&exam.certification) == Some(&domain) && q.value.runnable() && !ids.contains(id)
                    })
                    .map(|(id, _)| id)
                    .collect();
                pool.shuffle(&mut rng);
                // Over several attempts the whole bank comes up: never
                // answered first, then not yet solved, solved last (random
                // within each)
                pool.sort_by_key(|id| coverage_rank(&seen, id));
                drawn.extend(pool.into_iter().take(count as usize).cloned());
            }
            drawn.shuffle(&mut rng);
            ids.extend(drawn);
        }
        ids.into_iter()
            .filter_map(|id| {
                let q = &pack.questions.get(&id)?.value;
                if !q.runnable() {
                    tracing::info!(question = %id, "left out: needs {:?}", q.requires);
                    return None;
                }
                // The app's clusters keep their logical names
                Some((id, render::render(q, &render::pick(q, false), &q.cluster)))
            })
            .collect()
    }
}

/// The exams of `pack`, sized with the nodes `measured` on this machine
pub fn catalog(pack: &LoadedPack, measured: &crate::runtime::preflight::Footprint) -> Vec<ExamSummary> {
    pack.exams
        .iter()
        .filter_map(|(id, e)| {
            let cert = pack.pack.certifications.get(&e.value.certification)?;
            let fixed = e.value.questions.iter().filter(|id| pack.questions.get(*id).is_some_and(|q| q.value.runnable())).count() as u32;
            let topology = worst_topology(pack, &e.value);
            let timing = Timing::of(pack, &e.value, cert);
            Some(ExamSummary {
                memory_mb: crate::runtime::preflight::exam_memory_mb(&topology),
                minimum_mb: crate::runtime::preflight::exam_minimum_mb(&topology, measured),
                nodes: topology.values().map(|w| 1 + u32::from(*w)).sum(),
                clusters: topology.keys().cloned().collect(),
                id: id.clone(),
                title: e.value.title.clone(),
                description: e.value.description.clone(),
                certification: e.value.certification.clone(),
                questions: fixed + e.value.random.as_ref().map_or(0, |r| r.count),
                duration_minutes: (e.value.duration.as_ref().unwrap_or(&cert.duration).seconds().unwrap_or(0) / 60) as u32,
                pass_score: e.value.pass_score.unwrap_or(cert.pass_score),
                custom: id.starts_with(&format!("{}/", crate::lab::mine::PACK_ID)),
                question_list: e
                    .value
                    .questions
                    .iter()
                    .filter_map(|id| {
                        let q = &pack.questions.get(id)?.value;
                        let domain = q.certifications.get(&e.value.certification).cloned().unwrap_or_default();
                        q.runnable().then(|| ExamQuestion {
                            id: id.clone(),
                            title: q.title.clone(),
                            domain_title: cert.domain_title(&domain),
                            domain,
                            minutes: timing.minutes(q),
                            cluster: q.cluster.clone(),
                        })
                    })
                    .collect(),
                drawn: e.value.random.as_ref().map_or(0, |r| r.count),
            })
        })
        .collect()
}

/// How long an exam's questions take, minutes: a question's own
/// `estimate`, else its share of the exam's time by its points (its checks'
/// weights), as the exam itself shares it out
struct Timing {
    minutes: u32,
    points: u32,
}

impl Timing {
    fn of(pack: &LoadedPack, exam: &Exam, cert: &crate::lab::model::Certification) -> Self {
        let fixed: Vec<u32> = exam
            .questions
            .iter()
            .filter_map(|id| pack.questions.get(id))
            .filter(|q| q.value.runnable())
            .map(|q| points(&q.value))
            .collect();
        // Questions drawn as it starts count as its fixed ones do, on average
        let drawn = exam.random.as_ref().map_or(0, |r| r.count);
        let average = fixed.iter().sum::<u32>().checked_div(fixed.len() as u32).unwrap_or(1).max(1);
        Self {
            minutes: (exam.duration.as_ref().unwrap_or(&cert.duration).seconds().unwrap_or(0) / 60) as u32,
            points: fixed.iter().sum::<u32>() + drawn * average,
        }
    }

    fn minutes(&self, q: &Question) -> u32 {
        match q.estimate.as_ref().and_then(Duration::seconds) {
            Some(seconds) => (seconds as u32).div_ceil(60),
            None => (self.minutes * points(q)).div_ceil(self.points.max(1)).max(1),
        }
    }
}

/// A question's points: its checks' weights
fn points(q: &Question) -> u32 {
    q.checks.iter().map(|c| c.weight).sum()
}

/// The questions the candidate picked of one exam (`exam_id`), as an exam
/// of their own: an exam's questions are written to run together on its
/// clusters, others' may not be. Each runnable, timed by their suggested
/// times; kept apart from the exam's own attempts (its best stays its own)
pub fn practice_set(pack: &LoadedPack, exam_id: &str, question_ids: &[String]) -> AppResult<Exam> {
    let exam = &pack.exams.get(exam_id).ok_or_else(|| AppError::not_found(format!("no exam '{exam_id}'")))?.value;
    if question_ids.is_empty() {
        return Err(AppError::invalid("pick at least one question"));
    }
    // Each once, in the order picked
    let mut ids: Vec<String> = Vec::new();
    for id in question_ids {
        if !ids.contains(id) {
            ids.push(id.clone());
        }
    }
    let cert = pack.pack.certifications.get(&exam.certification).ok_or_else(|| AppError::invalid("unknown certification"))?;
    let timing = Timing::of(pack, exam, cert);
    let mut total = 0;
    for id in &ids {
        let q = &pack.questions.get(id).ok_or_else(|| AppError::not_found(format!("no question '{id}'")))?.value;
        if !exam.questions.contains(id) {
            return Err(AppError::invalid(format!("'{}' is not in {}: a set is of one exam's questions", q.title, exam.title)));
        }
        if !q.runnable() {
            return Err(AppError::invalid(format!("'{}' cannot run here", q.title)));
        }
        total += timing.minutes(q);
    }
    let what = match ids.as_slice() {
        [one] => pack.questions[one].value.title.clone(),
        many => format!("{} questions", many.len()),
    };
    Ok(Exam {
        title: format!("{}: {what}", exam.title),
        description: String::new(),
        certification: exam.certification.clone(),
        duration: Some(Duration(format!("{total}m"))),
        pass_score: exam.pass_score,
        questions: ids,
        random: None,
    })
}

/// Questions answered in earlier attempts: whether one ever got full marks
fn seen_questions(history: &[HistoryEntry]) -> HashMap<String, bool> {
    let mut seen = HashMap::new();
    for q in history.iter().flat_map(|h| &h.result.questions) {
        let solved: &mut bool = seen.entry(q.id.clone()).or_default();
        *solved |= q.max_points > 0 && q.points == q.max_points;
    }
    seen
}

/// Draw order over the bank: never answered, then not yet solved, then solved
fn coverage_rank(seen: &HashMap<String, bool>, id: &str) -> u8 {
    match seen.get(id) {
        None => 0,
        Some(false) => 1,
        Some(true) => 2,
    }
}

/// One cluster per name, as large as its most demanding question.
/// The clusters an exam can need: its fixed questions, and for a random draw
/// the largest each cluster gets among the questions it may draw
pub(super) fn worst_topology(pack: &LoadedPack, exam: &Exam) -> BTreeMap<String, u8> {
    let fixed = exam.questions.iter().filter_map(|id| pack.questions.get(id));
    let drawable = exam
        .random
        .as_ref()
        .into_iter()
        .flat_map(|_| pack.questions.values().filter(|q| q.value.certifications.contains_key(&exam.certification)));
    let mut clusters = BTreeMap::new();
    for q in fixed.chain(drawable).filter(|q| q.value.runnable()) {
        let workers: &mut u8 = clusters.entry(q.value.cluster.clone()).or_default();
        *workers = (*workers).max(q.value.workers);
    }
    clusters
}

pub(super) fn topology(questions: &[(String, Question)]) -> BTreeMap<String, u8> {
    let mut clusters = BTreeMap::new();
    for (_, q) in questions {
        let workers: &mut u8 = clusters.entry(q.cluster.clone()).or_default();
        *workers = (*workers).max(q.workers);
    }
    clusters
}

/// Split `count` questions across domains by weight (largest remainder).
pub(super) fn allocate(count: u32, weights: &BTreeMap<String, u32>) -> Vec<(String, u32)> {
    let total: u32 = weights.values().sum();
    if total == 0 {
        return Vec::new();
    }
    let mut shares: Vec<(String, u32, u32)> = weights.iter().map(|(d, w)| (d.clone(), count * w / total, (count * w) % total)).collect();
    let mut left = count - shares.iter().map(|s| s.1).sum::<u32>();
    shares.sort_by_key(|s| std::cmp::Reverse(s.2));
    for share in shares.iter_mut() {
        if left == 0 {
            break;
        }
        share.1 += 1;
        left -= 1;
    }
    shares.into_iter().map(|(d, n, _)| (d, n)).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lab::exam::{ExamResult, Mode, QuestionResult};

    fn entry(questions: &[(&str, u32, u32)]) -> HistoryEntry {
        HistoryEntry {
            attempt_id: String::new(),
            exam_id: String::new(),
            title: String::new(),
            certification: String::new(),
            mode: Mode::Practice,
            pass_score: 66,
            result: ExamResult {
                score: 0.0,
                passed: false,
                started_at: 0.0,
                finished_at: 0.0,
                questions: questions
                    .iter()
                    .map(|(id, points, max_points)| QuestionResult {
                        id: id.to_string(),
                        title: String::new(),
                        points: *points,
                        max_points: *max_points,
                        checks: Vec::new(),
                    })
                    .collect(),
                outside: Vec::new(),
                assisted: Vec::new(),
                prediction: None,
                paused: false,
            },
        }
    }

    fn core() -> LoadedPack {
        crate::lab::load::load(&std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../packs/core")).0.expect("the core pack loads")
    }

    /// A set is the questions picked of one exam, each once, timed by their
    /// suggested times; nothing picked, an unknown question or one of
    /// another exam is refused
    #[test]
    fn a_practice_set_is_questions_picked_of_one_exam() {
        let pack = core();
        let (exam_id, exam) = pack.exams.iter().find(|(_, e)| e.value.questions.len() >= 2).unwrap();
        let two = exam.value.questions[..2].to_vec();
        let set = practice_set(&pack, exam_id, &two).unwrap();
        assert_eq!(set.questions, two);
        assert_eq!((set.certification.as_str(), set.random.is_none()), (exam.value.certification.as_str(), true));
        assert_eq!(set.title, format!("{}: 2 questions", exam.value.title));
        assert!(set.duration.and_then(|d| d.seconds()).is_some_and(|s| s > 0));
        // Picked twice: once
        let twice = [two[0].clone(), two[0].clone()];
        assert_eq!(practice_set(&pack, exam_id, &twice).unwrap().questions, [two[0].clone()]);

        assert!(matches!(practice_set(&pack, exam_id, &[]), Err(AppError::Invalid { .. })));
        assert!(matches!(practice_set(&pack, "core/none", &two), Err(AppError::NotFound { .. })));
        assert!(matches!(practice_set(&pack, exam_id, &["core/none".into()]), Err(AppError::NotFound { .. })));
        let elsewhere = pack.questions.keys().find(|id| !exam.value.questions.contains(id)).unwrap().clone();
        assert!(matches!(practice_set(&pack, exam_id, &[two[0].clone(), elsewhere]), Err(AppError::Invalid { .. })));
    }

    /// An exam lists its runnable fixed questions, in order, with their
    /// domain in its certification and a time
    #[test]
    fn an_exam_lists_its_questions_with_their_domains() {
        let pack = core();
        let catalog = catalog(&pack, &Default::default());
        let (id, exam) = pack.exams.iter().find(|(_, e)| !e.value.questions.is_empty()).unwrap();
        let listed = &catalog.iter().find(|e| &e.id == id).unwrap().question_list;
        assert_eq!(listed.iter().map(|q| &q.id).collect::<Vec<_>>(), exam.value.questions.iter().collect::<Vec<_>>());
        assert!(listed.iter().all(|q| !q.domain.is_empty() && q.minutes > 0));
        // Named as the curriculum writes them, from the pack
        assert!(catalog.iter().flat_map(|e| &e.question_list).any(|q| q.domain_title == "Services & Networking"));
        // A domain the pack gives no title: its id in words
        let cka = &pack.pack.certifications["cka"];
        assert_eq!(cka.domain_title("pod-security"), "Pod security");
    }

    /// Without their own estimate, an exam's questions share its time by
    /// their points: together they take about the exam's time
    #[test]
    fn questions_share_the_exams_time_by_their_points() {
        let pack = core();
        let catalog = catalog(&pack, &Default::default());
        let summary = catalog
            .iter()
            .find(|s| {
                s.drawn == 0
                    && !s.question_list.is_empty()
                    && s.question_list.iter().all(|q| pack.questions[&q.id].value.estimate.is_none())
            })
            .expect("an exam of questions without estimates");
        let total: u32 = summary.question_list.iter().map(|q| q.minutes).sum();
        // Each rounded up: never under, at most a minute over each
        assert!(total >= summary.duration_minutes && total <= summary.duration_minutes + summary.question_list.len() as u32, "{total}");
    }

    #[test]
    fn draws_cover_the_bank_new_then_unsolved_then_solved() {
        // "a" solved once then failed: still solved; "b" never solved
        let history = [entry(&[("a", 4, 4), ("b", 1, 4)]), entry(&[("a", 0, 4), ("b", 3, 4)])];
        let seen = seen_questions(&history);
        let mut pool = vec!["a", "b", "c"];
        pool.sort_by_key(|id| coverage_rank(&seen, id));
        assert_eq!(pool, ["c", "b", "a"]);
    }
}
