package com.studysphere.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.LeaderboardEntryDTO;
import com.studysphere.dto.PagedResponse;
import com.studysphere.entity.User;
import com.studysphere.repository.QuizAttemptRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.LeaderboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class LeaderboardServiceImpl implements LeaderboardService {

    private static final Logger logger = LoggerFactory.getLogger(LeaderboardServiceImpl.class);
    private static final String GLOBAL_LEADERBOARD_KEY = "leaderboard:global";
    private static final String WEEKLY_LEADERBOARD_KEY = "leaderboard:weekly";
    private static final String SUBJECT_LEADERBOARD_KEY = "leaderboard:subject:";
    private static final Duration CACHE_TTL = Duration.ofMinutes(15);

    private final UserRepository userRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final RedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;

    @Value("${leaderboard.cache.enabled:true}")
    private boolean cacheEnabled;

    public LeaderboardServiceImpl(UserRepository userRepository,
                                   QuizAttemptRepository quizAttemptRepository,
                                   RedisTemplate<String, String> redisTemplate,
                                   ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<LeaderboardEntryDTO> getGlobalLeaderboard(int page, int size) {
        logger.info("Fetching global leaderboard: page={}, size={}", page, size);

        if (cacheEnabled) {
            try {
                String cached = redisTemplate.opsForValue().get(GLOBAL_LEADERBOARD_KEY + ":" + page + ":" + size);
                if (cached != null) {
                    logger.debug("Returning cached global leaderboard");
                    return objectMapper.readValue(cached, 
                        objectMapper.getTypeFactory().constructParametricType(PagedResponse.class, LeaderboardEntryDTO.class));
                }
            } catch (Exception e) {
                logger.warn("Redis unavailable, skipping cache: {}", e.getMessage());
                cacheEnabled = false;
            }
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "xpPoints"));
        Page<User> usersPage = userRepository.findAll(pageable);

        List<LeaderboardEntryDTO> entries = usersPage.getContent().stream()
                .map(this::mapToLeaderboardEntry)
                .collect(Collectors.toList());

        PagedResponse<LeaderboardEntryDTO> response = PagedResponse.<LeaderboardEntryDTO>builder()
                .content(entries)
                .page(page)
                .size(size)
                .totalElements(usersPage.getTotalElements())
                .totalPages(usersPage.getTotalPages())
                .last(usersPage.isLast())
                .build();

        if (cacheEnabled) {
            try {
                cacheLeaderboard(GLOBAL_LEADERBOARD_KEY + ":" + page + ":" + size, response);
            } catch (Exception e) {
                logger.warn("Failed to cache leaderboard: {}", e.getMessage());
            }
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<LeaderboardEntryDTO> getWeeklyLeaderboard(int page, int size) {
        logger.info("Fetching weekly leaderboard: page={}, size={}", page, size);

        LocalDate weekStart = LocalDate.now().with(TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        
        Pageable pageable = PageRequest.of(page, size);
        
        List<Object[]> results = quizAttemptRepository.findWeeklyPerformance(
                weekStart.atStartOfDay(), 
                pageable.getPageSize() * (page + 1)
        );

        List<LeaderboardEntryDTO> entries = results.stream()
                .skip((long) pageable.getPageSize() * page)
                .limit(pageable.getPageSize())
                .map(row -> mapToLeaderboardEntryFromQuery(row, pageable.getPageSize()))
                .collect(Collectors.toList());

        return PagedResponse.<LeaderboardEntryDTO>builder()
                .content(entries)
                .page(page)
                .size(size)
                .totalElements(results.size())
                .totalPages((results.size() + size - 1) / size)
                .last(entries.size() < size)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<LeaderboardEntryDTO> getSubjectLeaderboard(Long subjectId, int page, int size) {
        logger.info("Fetching subject leaderboard: subjectId={}, page={}, size={}", subjectId, page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "xpPoints"));
        
        List<Object[]> results = quizAttemptRepository.findSubjectPerformance(
                subjectId, 
                pageable.getPageSize() * (page + 1)
        );

        List<LeaderboardEntryDTO> entries = results.stream()
                .skip((long) pageable.getPageSize() * page)
                .limit(pageable.getPageSize())
                .map(row -> mapToLeaderboardEntryFromQuery(row, pageable.getPageSize()))
                .collect(Collectors.toList());

        return PagedResponse.<LeaderboardEntryDTO>builder()
                .content(entries)
                .page(page)
                .size(size)
                .totalElements(results.size())
                .totalPages((results.size() + size - 1) / size)
                .last(entries.size() < size)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LeaderboardEntryDTO> getTop3Leaderboard() {
        logger.info("Fetching top 3 leaderboard");

        Pageable top3 = PageRequest.of(0, 3, Sort.by(Sort.Direction.DESC, "xpPoints"));
        Page<User> topUsers = userRepository.findAll(top3);

        return topUsers.getContent().stream()
                .map(this::mapToLeaderboardEntry)
                .collect(Collectors.toList());
    }

    @Override
    public void refreshLeaderboardCache() {
        logger.info("Refreshing leaderboard cache");
        try {
            redisTemplate.delete(redisTemplate.keys(GLOBAL_LEADERBOARD_KEY + ":*"));
            redisTemplate.delete(redisTemplate.keys(WEEKLY_LEADERBOARD_KEY + ":*"));
            redisTemplate.delete(redisTemplate.keys(SUBJECT_LEADERBOARD_KEY + ":*"));
            logger.info("Leaderboard cache cleared");
        } catch (Exception e) {
            logger.error("Failed to refresh leaderboard cache: {}", e.getMessage());
        }
    }

    private LeaderboardEntryDTO mapToLeaderboardEntry(User user) {
        Double avgAccuracy = quizAttemptRepository.getAverageAccuracyByUserId(user.getId());
        Long attemptCount = quizAttemptRepository.countByUserId(user.getId());

        Double leaderboardScore = calculateLeaderboardScore(
                user.getXpPoints() != null ? user.getXpPoints() : 0,
                avgAccuracy != null ? avgAccuracy : 0.0,
                user.getStreakCount() != null ? user.getStreakCount() : 0
        );

        return LeaderboardEntryDTO.builder()
                .userId(user.getId())
                .username(user.getName())
                .totalXp(user.getXpPoints() != null ? user.getXpPoints() : 0)
                .averageAccuracy(avgAccuracy != null ? avgAccuracy : 0.0)
                .streakCount(user.getStreakCount() != null ? user.getStreakCount() : 0)
                .leaderboardScore(leaderboardScore)
                .build();
    }

    private LeaderboardEntryDTO mapToLeaderboardEntryFromQuery(Object[] row, int totalResults) {
        User user = (User) row[0];
        Double avgAccuracy = row[1] != null ? ((Number) row[1]).doubleValue() : null;
        Long streakCount = row[2] != null ? ((Number) row[2]).longValue() : null;

        Double leaderboardScore = calculateLeaderboardScore(
                user.getXpPoints() != null ? user.getXpPoints() : 0,
                avgAccuracy != null ? avgAccuracy : 0.0,
                streakCount != null ? streakCount.intValue() : 0
        );

        return LeaderboardEntryDTO.builder()
                .userId(user.getId())
                .username(user.getName())
                .totalXp(user.getXpPoints() != null ? user.getXpPoints() : 0)
                .averageAccuracy(avgAccuracy != null ? avgAccuracy : 0.0)
                .streakCount(streakCount != null ? streakCount.intValue() : 0)
                .leaderboardScore(leaderboardScore)
                .build();
    }

    private Double calculateLeaderboardScore(Integer totalXp, Double averageAccuracy, Integer streakCount) {
        // Formula: score = (totalXp * 0.5) + (averageAccuracy * 0.3) + (streakCount * 0.2)
        return (totalXp * 0.5) + (averageAccuracy * 0.3) + (streakCount * 0.2);
    }

    private void cacheLeaderboard(String key, PagedResponse<LeaderboardEntryDTO> response) {
        try {
            String json = objectMapper.writeValueAsString(response);
            redisTemplate.opsForValue().set(key, json, CACHE_TTL.toMinutes(), TimeUnit.MINUTES);
        } catch (JsonProcessingException e) {
            logger.warn("Failed to cache leaderboard: {}", e.getMessage());
        }
    }
}
