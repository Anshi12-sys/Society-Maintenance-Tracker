import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import logger from '../utils/logger.js';

// Simple text cleaner helper
const cleanText = (text) => {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .trim();
};

/**
 * Suggest a category based on keywords in title & description
 */
export const suggestCategory = async (title, description) => {
  try {
    const text = cleanText(`${title} ${description}`);
    const categories = await Category.find();

    // Map categories to list of diagnostic keywords
    const categoryKeywords = {
      Plumbing: ['pipe', 'leak', 'clog', 'sink', 'tap', 'water', 'basin', 'drain', 'toilet', 'flush', 'shower', 'plumber'],
      Electrical: ['light', 'power', 'socket', 'plug', 'switch', 'spark', 'wire', 'fuse', 'meter', 'bulb', 'flicker', 'electrician'],
      'HVAC/Air Conditioning': ['ac', 'air', 'conditioner', 'cool', 'heat', 'hvac', 'fan', 'compressor', 'ventilation', 'thermostat'],
      Security: ['gate', 'cctv', 'camera', 'guard', 'stranger', 'patrol', 'lock', 'access', 'thief', 'robbery', 'intercom'],
      'Carpentry & Repairs': ['door', 'window', 'hinge', 'handle', 'table', 'chair', 'furniture', 'wood', 'repair', 'broken', 'cabinet'],
    };

    let bestCategory = categories[0]; // fallback default
    let maxMatches = 0;

    for (const cat of categories) {
      const keywords = categoryKeywords[cat.name] || [];
      const matches = keywords.filter((word) => text.includes(word)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        bestCategory = cat;
      }
    }

    return {
      categoryId: bestCategory._id,
      categoryName: bestCategory.name,
      confidence: maxMatches > 0 ? Math.min(0.5 + maxMatches * 0.1, 0.95) : 0.5,
    };
  } catch (error) {
    logger.error(`AI Category suggestion failed: ${error.message}`);
    return null;
  }
};

/**
 * Predict priority level based on severity keywords
 */
export const predictPriority = (title, description) => {
  const text = cleanText(`${title} ${description}`);

  const urgentKeywords = ['fire', 'smoke', 'sparking', 'flood', 'burst', 'danger', 'shock', 'robbery', 'theft', 'stuck', 'emergency', 'gas leak', 'lift trap'];
  const highKeywords = ['leak', 'no power', 'broken lock', 'gate broken', 'cctv down', 'no water', 'clogged', 'darkness'];
  
  const urgentMatches = urgentKeywords.some((word) => text.includes(word));
  if (urgentMatches) {
    return { priority: 'urgent', confidence: 0.9 };
  }

  const highMatches = highKeywords.some((word) => text.includes(word));
  if (highMatches) {
    return { priority: 'high', confidence: 0.85 };
  }

  // Medium default, unless very short text
  if (text.split(' ').length < 5) {
    return { priority: 'low', confidence: 0.7 };
  }

  return { priority: 'medium', confidence: 0.75 };
};

/**
 * Calculate Jaccard similarity between two sets of words
 */
const getJaccardSimilarity = (str1, str2) => {
  const words1 = new Set(cleanText(str1).split(/\s+/));
  const words2 = new Set(cleanText(str2).split(/\s+/));

  const intersection = new Set([...words1].filter((x) => words2.has(x)));
  const union = new Set([...words1, ...words2]);

  if (union.size === 0) return 0;
  return intersection.size / union.size;
};

/**
 * Detect potential duplicate complaints in the society
 */
export const detectDuplicateComplaint = async (title, description) => {
  try {
    // Find active complaints raised in the last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const activeComplaints = await Complaint.find({
      status: { $in: ['open', 'assigned', 'in_progress', 'reopened'] },
      createdAt: { $gte: sevenDaysAgo },
    }).populate('resident', 'name flatNumber');

    const duplicates = [];

    for (const comp of activeComplaints) {
      const similarity = getJaccardSimilarity(
        `${title} ${description}`,
        `${comp.title} ${comp.description}`
      );

      // If text similarity matches above 35% Jaccard index (which indicates substantial word overlap)
      if (similarity > 0.35) {
        duplicates.push({
          complaintId: comp._id,
          title: comp.title,
          flatNumber: comp.resident ? comp.resident.flatNumber : 'N/A',
          status: comp.status,
          similarityScore: Math.round(similarity * 100) / 100,
        });
      }
    }

    // Sort duplicates by highest similarity
    duplicates.sort((a, b) => b.similarityScore - a.similarityScore);

    return {
      isDuplicatePossible: duplicates.length > 0,
      matches: duplicates,
    };
  } catch (error) {
    logger.error(`AI Duplicate detection failed: ${error.message}`);
    return { isDuplicatePossible: false, matches: [] };
  }
};

/**
 * Generate a short summary for dashboard feeds
 */
export const generateSummary = (title, description) => {
  const sentences = description.split(/[.!?]+/);
  const firstSentence = sentences[0] ? sentences[0].trim() : '';

  let summary = firstSentence;
  if (summary.length > 80) {
    summary = summary.substring(0, 77) + '...';
  } else if (summary.length < 15) {
    summary = title;
  }

  return summary;
};
