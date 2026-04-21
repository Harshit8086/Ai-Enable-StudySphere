-- =====================================================
-- AI ADAPTIVE QUIZ GENERATOR - DATABASE SCHEMA
-- =====================================================

-- Question Types Enum
CREATE TYPE question_type AS ENUM ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER');

-- Performance Level Enum  
CREATE TYPE performance_level AS ENUM ('WEAK', 'AVERAGE', 'STRONG');

-- =====================================================
-- QUIZ TABLE
-- =====================================================
CREATE TABLE quizzes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    difficulty VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    total_marks DOUBLE NOT NULL DEFAULT 0,
    time_limit_minutes INT NOT NULL DEFAULT 30,
    subject_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_quiz_subject (subject_id),
    INDEX idx_quiz_user (user_id),
    INDEX idx_quiz_created (created_at),
    
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- QUESTION TABLE
-- =====================================================
CREATE TABLE questions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question_text TEXT NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'MCQ',
    options JSON,
    correct_answer TEXT NOT NULL,
    difficulty VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    marks DOUBLE NOT NULL DEFAULT 1.0,
    quiz_id BIGINT NOT NULL,
    
    INDEX idx_question_quiz (quiz_id),
    
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- QUIZ ATTEMPT TABLE (UPDATED)
-- =====================================================
CREATE TABLE quiz_attempts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    quiz_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    score DOUBLE NOT NULL DEFAULT 0,
    accuracy_percentage DOUBLE NOT NULL DEFAULT 0,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    performance_level VARCHAR(20) NOT NULL DEFAULT 'WEAK',
    
    -- New fields
    total_questions INT NOT NULL DEFAULT 0,
    correct_answers_count INT NOT NULL DEFAULT 0,
    wrong_answers_count INT NOT NULL DEFAULT 0,
    suggested_next_difficulty VARCHAR(20),
    
    INDEX idx_attempt_quiz (quiz_id),
    INDEX idx_attempt_user (user_id),
    INDEX idx_attempt_completed (completed_at),
    INDEX idx_attempt_performance (performance_level),
    
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- USER ANSWER TABLE (NEW)
-- =====================================================
CREATE TABLE user_answers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    quiz_attempt_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    selected_answer TEXT,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    marks_obtained DOUBLE NOT NULL DEFAULT 0,
    
    INDEX idx_user_answer_attempt (quiz_attempt_id),
    INDEX idx_user_answer_question (question_id),
    
    FOREIGN KEY (quiz_attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- SAMPLE DATA - SAMPLE QUESTIONS FOR TESTING
-- =====================================================

-- Sample Quiz
-- INSERT INTO quizzes (title, difficulty, total_marks, time_limit_minutes, subject_id, user_id)
-- VALUES ('Sample Math Quiz', 'MEDIUM', 10.0, 30, 1, 1);

-- Sample Questions
-- INSERT INTO questions (question_text, type, options, correct_answer, difficulty, marks, quiz_id)
-- VALUES 
-- ('What is 2 + 2?', 'MCQ', '["3", "4", "5", "6"]', '4', 'EASY', 2.0, 1),
-- ('The Earth is flat. True or False?', 'TRUE_FALSE', NULL, 'False', 'EASY', 1.0, 1),
-- ('Define photosynthesis.', 'SHORT_ANSWER', NULL, 'process', 'MEDIUM', 3.0, 1);

-- =====================================================
-- QUERIES FOR PERFORMANCE ANALYTICS
-- =====================================================

-- Get total quizzes attempted by user
-- SELECT COUNT(*) FROM quiz_attempts WHERE user_id = ?;

-- Get average accuracy by user
-- SELECT AVG(accuracy_percentage) FROM quiz_attempts WHERE user_id = ?;

-- Get performance by difficulty for user
-- SELECT difficulty, COUNT(*) FROM quizzes WHERE user_id = ? GROUP BY difficulty;

-- Get weak subjects (avg accuracy < 50%)
-- SELECT s.id, s.name, AVG(qa.accuracy_percentage) as avg_accuracy
-- FROM quiz_attempts qa
-- JOIN quizzes q ON qa.quiz_id = q.id
-- JOIN subjects s ON q.subject_id = s.id
-- WHERE qa.user_id = ?
-- GROUP BY s.id, s.name
-- HAVING avg_accuracy < 50;

-- =====================================================
-- PAGINATED HISTORY QUERY
-- =====================================================
-- SELECT qa.* FROM quiz_attempts qa
-- JOIN quizzes q ON qa.quiz_id = q.id
-- WHERE qa.user_id = ?
-- AND (? IS NULL OR q.subject_id = ?)
-- AND (? IS NULL OR q.difficulty = ?)
-- ORDER BY qa.completed_at DESC
-- LIMIT ? OFFSET ?;

-- =====================================================
-- QUIZ ATTEMPT DETAILS QUERY
-- =====================================================
-- SELECT 
--     qa.id as attempt_id,
--     q.id as quiz_id,
--     q.title,
--     s.name as subject_name,
--     q.difficulty,
--     q.time_limit_minutes,
--     qa.completed_at,
--     qa.score,
--     q.total_marks,
--     qa.accuracy_percentage,
--     qa.performance_level,
--     qa.suggested_next_difficulty,
--     qa.total_questions,
--     qa.correct_answers_count,
--     qa.wrong_answers_count
-- FROM quiz_attempts qa
-- JOIN quizzes q ON qa.quiz_id = q.id
-- JOIN subjects s ON q.subject_id = s.id
-- WHERE qa.id = ? AND qa.user_id = ?;

-- =====================================================
-- QUESTION REVIEW QUERY
-- =====================================================
-- SELECT 
--     q.id as question_id,
--     q.question_text,
--     q.type,
--     q.options,
--     ua.selected_answer,
--     q.correct_answer,
--     ua.is_correct,
--     ua.marks_obtained,
--     q.marks as total_marks,
--     q.difficulty
-- FROM user_answers ua
-- JOIN questions q ON ua.question_id = q.id
-- WHERE ua.quiz_attempt_id = ?
-- ORDER BY q.id;

-- =====================================================
-- COMPETITION MATCH TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS competition_matches (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    quiz_id BIGINT NOT NULL,
    player1_id BIGINT NOT NULL,
    player2_id BIGINT,
    player1_score DOUBLE NOT NULL DEFAULT 0,
    player2_score DOUBLE NOT NULL DEFAULT 0,
    winner_id BIGINT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP NULL,
    player1_xp_earned INT NOT NULL DEFAULT 0,
    player2_xp_earned INT NOT NULL DEFAULT 0,
    
    INDEX idx_match_player1 (player1_id),
    INDEX idx_match_player2 (player2_id),
    INDEX idx_match_status (status),
    INDEX idx_match_quiz (quiz_id),
    
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
    FOREIGN KEY (player1_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (player2_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (winner_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE competition_matches ADD COLUMN player1_submitted BOOLEAN DEFAULT FALSE;
ALTER TABLE competition_matches ADD COLUMN player2_submitted BOOLEAN DEFAULT FALSE;

-- =====================================================
-- MATCH ANSWER TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS match_answers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    match_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    question_id BIGINT NOT NULL,
    selected_answer VARCHAR(1000),
    is_correct BOOLEAN DEFAULT FALSE,
    
    INDEX idx_answer_match (match_id),
    INDEX idx_answer_user (user_id),
    INDEX idx_answer_question (question_id),
    
    FOREIGN KEY (match_id) REFERENCES competition_matches(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- QUESTION EXPLANATION TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS question_explanations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question_id BIGINT NOT NULL,
    quiz_attempt_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    explanation_text VARCHAR(2000),
    improvement_suggestion VARCHAR(1000),
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_explanation_attempt (quiz_attempt_id),
    INDEX idx_explanation_user (user_id),
    INDEX idx_explanation_question (question_id),
    
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
    FOREIGN KEY (quiz_attempt_id) REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add topic_id column to questions table (for 3D review topic grouping)
ALTER TABLE questions ADD COLUMN topic_id BIGINT;
ALTER TABLE questions ADD FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE SET NULL;
CREATE INDEX idx_question_topic ON questions(topic_id);

