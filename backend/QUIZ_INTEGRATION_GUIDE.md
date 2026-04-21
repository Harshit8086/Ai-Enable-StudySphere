# AI Adaptive Quiz Generator - Integration Guide

## Overview
This module allows users to generate AI-powered adaptive quizzes based on subjects and topics, attempt them, and receive performance analytics with difficulty recommendations.

## API Endpoints

### 1. Generate Quiz
**POST** `/api/quizzes/generate`

Generates a new quiz based on subject, topics, and difficulty.

#### Request Body:
```json
{
    "subjectId": 1,
    "topicIds": [1, 2, 3],
    "difficulty": "MEDIUM",
    "numberOfQuestions": 10,
    "timeLimitMinutes": 30
}
```

#### Response:
```json
{
    "id": 1,
    "title": "Quiz: Mathematics - Algebra, Calculus",
    "difficulty": "MEDIUM",
    "totalMarks": 15.0,
    "timeLimitMinutes": 30,
    "subjectId": 1,
    "subjectName": "Mathematics",
    "createdAt": "2024-01-15T10:30:00",
    "questions": [
        {
            "id": 1,
            "questionText": "What is the value of x in 2x + 5 = 15?",
            "type": "MCQ",
            "options": ["A) 3", "B) 5", "C) 7", "D) 10"],
            "difficulty": "MEDIUM",
            "marks": 1.5
        }
    ]
}
```

---

### 2. Submit Quiz Attempt
**POST** `/api/quizzes/submit`

Submits quiz answers and returns score with performance analysis.

#### Request Body:
```json
{
    "quizId": 1,
    "answers": {
        "1": "B",
        "2": "True",
        "3": "5"
    }
}
```

#### Response:
```json
{
    "attemptId": 1,
    "quizId": 1,
    "quizTitle": "Quiz: Mathematics - Algebra",
    "score": 12.0,
    "accuracyPercentage": 80.0,
    "performanceLevel": "STRONG",
    "suggestedNextDifficulty": "HARD",
    "completedAt": "2024-01-15T10:45:00",
    "questionResults": [
        {
            "questionId": 1,
            "questionText": "What is the value of x in 2x + 5 = 15?",
            "userAnswer": "B",
            "correctAnswer": "B",
            "isCorrect": true,
            "marksObtained": 1.5
        }
    ]
}
```

---

### 3. Get Quiz by ID
**GET** `/api/quizzes/{quizId}`

Retrieves a specific quiz with all questions.

---

### 4. Get Quiz History
**GET** `/api/quizzes/history`

Returns all quizzes attempted by the current user.

---

### 5. Get Performance Summary
**GET** `/api/quizzes/performance-summary`

Returns comprehensive performance analytics.

#### Response:
```json
{
    "totalQuizzesAttempted": 25,
    "averageAccuracy": 72.5,
    "recommendedDifficulty": "MEDIUM",
    "weakSubjects": [
        {
            "subjectId": 2,
            "subjectName": "Physics",
            "averageAccuracy": 45.0,
            "attemptCount": 5
        }
    ],
    "strongSubjects": [
        {
            "subjectId": 1,
            "subjectName": "Mathematics",
            "averageAccuracy": 85.0,
            "attemptCount": 10
        }
    ],
    "performanceByDifficulty": {
        "WEAK": 5,
        "AVERAGE": 12,
        "STRONG": 8
    }
}
```

---

## Adaptive Difficulty Logic

After each quiz attempt, the system automatically suggests the next difficulty level:

| Performance Level | Accuracy | Suggested Next Difficulty |
|------------------|----------|---------------------------|
| WEAK             | < 40%    | EASY                      |
| AVERAGE          | 40-75%   | Same as current          |
| STRONG           | > 75%    | HARD                      |

---

## Performance Summary Details

The performance summary provides:
- **Total Quizzes Attempted**: Count of all quiz attempts
- **Average Accuracy**: Overall accuracy percentage across all attempts
- **Recommended Difficulty**: Suggested difficulty based on average performance
- **Weak Subjects**: Subjects with accuracy below 50%
- **Strong Subjects**: Subjects with accuracy above 70%
- **Performance by Difficulty**: Distribution of WEAK/AVERAGE/STRONG results

---

## Security

All endpoints are secured with JWT authentication. Include the JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## Database Tables

The module creates three main tables:
1. **quizzes** - Stores quiz metadata
2. **questions** - Stores individual questions
3. **quiz_attempts** - Stores user attempt results

All tables have proper indexes for performance optimization.

---

## Future AI Integration

The `AiQuizService` currently provides mock questions. To integrate with OpenAI or other AI services:

1. Implement a new class that extends `AiQuizService`
2. Override the `generateQuestions` method
3. Make API calls to your preferred AI service
4. Parse the response into `QuestionDTO` objects

Example integration point:
```java
@Service
@Primary
public class OpenAiQuizService implements AiQuizService {
    // Implement AI API calls here
}
```
