import api from './axios.js';

/**
 * Upload CV file for analysis (returns full structured JSON analysis).
 */
export const upload = (formData) =>
  api.post('/ai/infer', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });

/**
 * Download AI-generated improved CV as PDF from Laravel.
 * @param {object} improvedStructured  - The improved_structured field from analysis result
 * @param {string} template            - 'modern' | 'minimal' | 'executive'
 * @param {string} targetRole
 */
export const downloadPdf = (improvedStructured, template = 'modern', targetRole = 'Professional') =>
  api.post(
    '/ai/cv/pdf',
    { improved_structured: improvedStructured, template, target_role: targetRole },
    { responseType: 'blob', timeout: 60000 },
  );
