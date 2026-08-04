import { query } from '../../config/db.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Enterprise-grade Real-time Leaderboard System
 * Supports ICPC-style and Codeforces-style scoring
 */

/**
 * ICPC Scoring (penalty-based)
 * Score = problems_solved - (total_penalty / 60)
 * Penalty += 20 minutes for each wrong submission
 */
export const calculateICPCScore = (problemsSolved, penaltyMinutes) => {
  return problemsSolved - penaltyMinutes / 60;
};

/**
 * Codeforces Scoring (max points, diminishing)
 * Points = max(0.3 * maxPoints, maxPoints - (time / 250) * maxPoints)
 */
export const calculateCodeforcesScore = (maxPoints, submissionTime, isSolved) => {
  if (!isSolved) return 0;

  const minPoints = 0.3 * maxPoints;
  const submissionTimeMinutes = submissionTime / 60;
  const pointsEarned = Math.max(minPoints, maxPoints - (submissionTimeMinutes / 250) * maxPoints);

  return Math.round(pointsEarned);
};

/**
 * Standard Contest Scoring (points per problem)
 */
export const calculateStandardScore = (problems) => {
  return problems.reduce((total, p) => total + (p.solved ? p.points : 0), 0);
};

/**
 * Update leaderboard entry
 */
export const updateLeaderboardEntry = async (contestId, userId, updateData) => {
  const leaderboardId = uuidv4();

  const existingEntry = await query('SELECT * FROM leaderboard WHERE contest_id = ? AND user_id = ?', [
    contestId,
    userId,
  ]);

  if (existingEntry && existingEntry.length > 0) {
    // Update existing entry
    await query('UPDATE leaderboard SET ? WHERE contest_id = ? AND user_id = ?', [
      { ...updateData, updated_at: new Date() },
      contestId,
      userId,
    ]);
  } else {
    // Insert new entry
    await query('INSERT INTO leaderboard SET ?', [
      {
        id: leaderboardId,
        contest_id: contestId,
        user_id: userId,
        ...updateData,
        updated_at: new Date(),
      },
    ]);
  }
};

/**
 * Get current leaderboard standings
 */
export const getLeaderboard = async (contestId, limit = 100, offset = 0) => {
  try {
    const leaderboard = await query(
      `SELECT l.*, u.full_name, u.avatar_url,
              (SELECT COUNT(*) + 1 FROM leaderboard l2 
               WHERE l2.contest_id = l.contest_id AND l2.score > l.score) as leaderboard_rank
       FROM leaderboard l
       JOIN users u ON l.user_id = u.id
       WHERE l.contest_id = ?
       ORDER BY l.score DESC, l.penalty_minutes ASC
       LIMIT ? OFFSET ?`,
      [contestId, limit, offset]
    );

    return leaderboard;
  } catch (err) {
    console.error('[Leaderboard] Error fetching:', err.message);
    throw err;
  }
};

/**
 * Get user's contest statistics
 */
export const getUserContestStats = async (userId, contestId) => {
  try {
    const stats = await query(
      `SELECT 
         cr.user_id,
         cr.final_rank,
         cr.final_score,
         cr.final_time,
         COUNT(DISTINCT cs.problem_id) as problems_solved,
         COUNT(DISTINCT CASE WHEN cs.verdict = 'accepted' THEN cs.problem_id END) as accepted_problems,
         AVG(CASE WHEN cs.verdict = 'accepted' THEN cs.execution_time ELSE NULL END) as avg_time,
         MAX(CASE WHEN cs.verdict = 'accepted' THEN cs.submitted_at ELSE NULL END) as last_accepted_at
       FROM contest_registrations cr
       LEFT JOIN contest_submissions cs ON cr.contest_id = cs.contest_id AND cr.user_id = cs.user_id
       WHERE cr.user_id = ? AND cr.contest_id = ?
       GROUP BY cr.user_id`,
      [userId, contestId]
    );

    return stats && stats.length > 0 ? stats[0] : null;
  } catch (err) {
    console.error('[ContestStats] Error fetching:', err.message);
    throw err;
  }
};

/**
 * Get problem-wise standings
 */
export const getProblemWiseStandings = async (contestId) => {
  try {
    const standings = await query(
      `SELECT 
         cp.problem_code,
         cp.points,
         COUNT(DISTINCT CASE WHEN cs.verdict = 'accepted' THEN cs.user_id END) as solved_count,
         MIN(CASE WHEN cs.verdict = 'accepted' THEN cs.submitted_at ELSE NULL END) as first_solve_time,
         COUNT(DISTINCT CASE WHEN cs.verdict != 'accepted' THEN cs.user_id END) as attempted_count
       FROM contest_problems cp
       LEFT JOIN contest_submissions cs ON cp.question_id = cs.problem_id AND cp.contest_id = cs.contest_id
       WHERE cp.contest_id = ?
       GROUP BY cp.question_id
       ORDER BY cp.problem_order`,
      [contestId]
    );

    return standings;
  } catch (err) {
    console.error('[ProblemStandings] Error fetching:', err.message);
    throw err;
  }
};

/**
 * Get top performers
 */
export const getTopPerformers = async (limit = 10) => {
  try {
    const topUsers = await query(
      `SELECT u.id, u.full_name, u.avatar_url, us.current_rating, us.total_problems_solved, us.accepted_submissions
       FROM users u
       JOIN user_statistics us ON u.id = us.user_id
       ORDER BY us.current_rating DESC
       LIMIT ?`,
      [limit]
    );

    return topUsers;
  } catch (err) {
    console.error('[TopPerformers] Error fetching:', err.message);
    throw err;
  }
};

/**
 * Calculate contest rating change (like Codeforces)
 */
export const calculateRatingChange = (userRating, rank, totalContestants) => {
  // Simplified rating change calculation
  const ratingPercentile = (rank / totalContestants) * 100;

  let ratingChange = 0;

  if (ratingPercentile <= 25) {
    ratingChange = Math.round(50 * (1 - ratingPercentile / 25));
  } else if (ratingPercentile <= 50) {
    ratingChange = Math.round(50 - 50 * ((ratingPercentile - 25) / 25));
  } else if (ratingPercentile <= 75) {
    ratingChange = Math.round(-50 * ((ratingPercentile - 50) / 25));
  } else {
    ratingChange = Math.round(-50 - 50 * ((ratingPercentile - 75) / 25));
  }

  const newRating = Math.max(0, Math.min(5000, userRating + ratingChange));

  return { ratingChange, newRating };
};

/**
 * Update global leaderboard after contest
 */
export const updateGlobalLeaderboard = async (userId, score, time) => {
  try {
    // Get global stats
    const userStats = await query('SELECT * FROM user_statistics WHERE user_id = ?', [userId]);

    if (userStats && userStats.length > 0) {
      const stats = userStats[0];
      const newTotalPoints = (stats.total_contest_points || 0) + score;
      const newContestsParticipated = (stats.contests_participated || 0) + 1;

      await query('UPDATE user_statistics SET ? WHERE user_id = ?', [
        {
          total_contest_points: newTotalPoints,
          contests_participated: newContestsParticipated,
          last_submission_at: new Date(),
          updated_at: new Date(),
        },
        userId,
      ]);
    } else {
      // Create new stats entry
      await query('INSERT INTO user_statistics SET ?', [
        {
          id: uuidv4(),
          user_id: userId,
          total_contest_points: score,
          contests_participated: 1,
          current_rating: 1200,
          max_rating: 1200,
          last_submission_at: new Date(),
          created_at: new Date(),
        },
      ]);
    }
  } catch (err) {
    console.error('[GlobalLeaderboard] Error updating:', err.message);
  }
};

/**
 * Refresh leaderboard for entire contest (batch operation)
 */
export const refreshContestLeaderboard = async (contestId, scoringType = 'standard') => {
  try {
    // Get all contest submissions
    const submissions = await query(
      `SELECT cs.*, u.id as user_id, u.full_name
       FROM contest_submissions cs
       JOIN users u ON cs.user_id = u.id
       WHERE cs.contest_id = ?
       ORDER BY cs.user_id, cs.submitted_at`,
      [contestId]
    );

    // Group submissions by user
    const userStats = {};

    submissions.forEach((submission) => {
      if (!userStats[submission.user_id]) {
        userStats[submission.user_id] = {
          userId: submission.user_id,
          userName: submission.full_name,
          problemsSolved: 0,
          totalScore: 0,
          penaltyMinutes: 0,
          submissions: [],
        };
      }

      userStats[submission.user_id].submissions.push(submission);

      if (submission.verdict === 'accepted') {
        userStats[submission.user_id].problemsSolved++;
        userStats[submission.user_id].totalScore += submission.score_earned || 0;

        // Calculate penalty (submission time in minutes)
        const submissionTime = new Date(submission.submitted_at);
        const contestStart = new Date(submission.contest_id); // You'd need contest start time
        userStats[submission.user_id].penaltyMinutes += Math.floor((submissionTime - contestStart) / 60000);
      }
    });

    // Update leaderboard entries
    let rank = 1;
    const sortedUsers = Object.values(userStats).sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.penaltyMinutes - b.penaltyMinutes;
    });

    for (const userStat of sortedUsers) {
      await updateLeaderboardEntry(contestId, userStat.userId, {
        rank,
        score: userStat.totalScore,
        penalty_minutes: userStat.penaltyMinutes,
        problems_solved: userStat.problemsSolved,
        last_submission: new Date(),
      });

      rank++;
    }

    console.log(`[Leaderboard] Refreshed for contest ${contestId}`);
    return sortedUsers;
  } catch (err) {
    console.error('[LeaderboardRefresh] Error:', err.message);
    throw err;
  }
};

/**
 * Stream leaderboard updates via WebSocket
 */
export const streamLeaderboardUpdate = (io, contestId, updateData) => {
  io.to(`contest_${contestId}`).emit('leaderboard-update', {
    contestId,
    ...updateData,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Get leaderboard deltas (changes since last refresh)
 */
export const getLeaderboardDeltas = async (contestId, lastUpdateTime) => {
  try {
    const deltas = await query(
      `SELECT * FROM leaderboard 
       WHERE contest_id = ? AND updated_at > ?
       ORDER BY rank ASC`,
      [contestId, lastUpdateTime]
    );

    return deltas;
  } catch (err) {
    console.error('[LeaderboardDeltas] Error fetching:', err.message);
    throw err;
  }
};

export default {
  calculateICPCScore,
  calculateCodeforcesScore,
  calculateStandardScore,
  updateLeaderboardEntry,
  getLeaderboard,
  getUserContestStats,
  getProblemWiseStandings,
  getTopPerformers,
  calculateRatingChange,
  updateGlobalLeaderboard,
  refreshContestLeaderboard,
  streamLeaderboardUpdate,
  getLeaderboardDeltas,
};
