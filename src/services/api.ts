import type { PatientsResponse, AssessmentSubmission, SubmissionResponse } from '../types';

const API_BASE_URL = 'https://assessment.ksensetech.com/api';
const API_KEY = 'ak_cdb1ade4e10ebdab2cec975f4ef0fbe1b7c899cb7de6390a';

const MAX_RETRIES = 5;
const RETRY_DELAY = 1000; // 1 second
const BASE_RATE_LIMIT_DELAY = 3000; // 3 seconds base delay for rate limiting
const PAGE_REQUEST_DELAY = 800; // Delay between page requests to avoid rate limiting

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry<T>(
  url: string,
  options: RequestInit,
  retries = MAX_RETRIES,
  attemptNumber = 1
): Promise<T> {
  try {
    const response = await fetch(url, options);
    
    // Handle rate limiting (429) with exponential backoff - check BEFORE parsing JSON
    if (response.status === 429) {
      if (retries > 0) {
        // Check for Retry-After header
        const retryAfter = response.headers.get('Retry-After');
        let delay = BASE_RATE_LIMIT_DELAY;
        
        if (retryAfter) {
          // If Retry-After is provided, use it (in seconds)
          delay = parseInt(retryAfter, 10) * 1000;
        } else {
          // Exponential backoff: 3s, 6s, 12s, 24s, etc.
          delay = BASE_RATE_LIMIT_DELAY * Math.pow(2, attemptNumber - 1);
        }
        
        console.log(`Rate limited. Retrying after ${delay}ms (attempt ${attemptNumber + 1}/${MAX_RETRIES + 1})`);
        await sleep(delay);
        return fetchWithRetry<T>(url, options, retries - 1, attemptNumber + 1);
      }
      throw new Error('Rate limit exceeded. Please try again later.');
    }
    
    // Handle server errors (500, 503) with retry - check BEFORE parsing JSON
    if (response.status === 500 || response.status === 503) {
      if (retries > 0) {
        const delay = RETRY_DELAY * attemptNumber; // Linear backoff for server errors
        console.log(`Server error ${response.status}. Retrying after ${delay}ms`);
        await sleep(delay);
        return fetchWithRetry<T>(url, options, retries - 1, attemptNumber + 1);
      }
      throw new Error(`Server error: ${response.status}`);
    }
    
    if (!response.ok) {
      // Try to get error message from response body if possible
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData && errorData.message) {
          errorMessage = errorData.message;
        }
      } catch {
        // Ignore JSON parsing errors for error responses
      }
      throw new Error(errorMessage);
    }
    
    // Parse JSON response only if status is OK
    const data = await response.json();
    
    // Validate response structure for PatientsResponse
    if (url.includes('/patients') && (!data || !data.data || !Array.isArray(data.data))) {
      throw new Error('Invalid response format: expected data array');
    }
    
    return data as T;
  } catch (error) {
    // Handle JSON parsing errors and network errors
    if (retries > 0) {
      if (error instanceof TypeError || 
          (error instanceof Error && (
            error.message.includes('Server error') ||
            error.message.includes('fetch') ||
            error.message.includes('JSON') ||
            error.message.includes('Invalid response') ||
            error.message.includes('Rate limit')
          ))) {
        const delay = RETRY_DELAY * attemptNumber;
        console.log(`Retrying after error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        await sleep(delay);
        return fetchWithRetry<T>(url, options, retries - 1, attemptNumber + 1);
      }
    }
    throw error;
  }
}

export async function fetchPatients(page = 1, limit = 5): Promise<PatientsResponse> {
  const url = `${API_BASE_URL}/patients?page=${page}&limit=${limit}`;
  
  const options: RequestInit = {
    method: 'GET',
    headers: {
      'x-api-key': API_KEY,
    },
  };
  
  return fetchWithRetry<PatientsResponse>(url, options);
}

export async function fetchAllPatients(
  onProgress?: (page: number, totalPages: number) => void
): Promise<PatientsResponse['data']> {
  const allPatients: PatientsResponse['data'] = [];
  let currentPage = 1;
  let hasNext = true;
  let totalPages = 0;
  
  // First, get the first page to know total pages
  try {
    const firstResponse = await fetchPatients(1, 20);
    
    // Validate response structure
    if (!firstResponse || !firstResponse.data || !Array.isArray(firstResponse.data)) {
      throw new Error('Invalid response format for first page');
    }
    
    allPatients.push(...firstResponse.data);
    hasNext = firstResponse.pagination?.hasNext ?? false;
    totalPages = firstResponse.pagination?.totalPages ?? 1;
    currentPage = 2;
    
    if (onProgress) {
      onProgress(1, totalPages);
    }
  } catch (error) {
    console.error('Error fetching first page:', error);
    throw error;
  }
  
  // Fetch remaining pages
  while (hasNext) {
    try {
      await sleep(PAGE_REQUEST_DELAY); // Delay before each request
      const response = await fetchPatients(currentPage, 20);
      
      // Validate response structure
      if (!response || !response.data || !Array.isArray(response.data)) {
        throw new Error(`Invalid response format for page ${currentPage}`);
      }
      
      allPatients.push(...response.data);
      hasNext = response.pagination?.hasNext ?? false;
      
      if (onProgress) {
        onProgress(currentPage, totalPages);
      }
      
      currentPage++;
    } catch (error) {
      console.error(`Error fetching page ${currentPage}:`, error);
      // If it's a rate limit error or invalid response, wait longer and retry the same page
      if (error instanceof Error && (
        error.message.includes('Rate limit') ||
        error.message.includes('Invalid response')
      )) {
        console.log(`Retrying page ${currentPage} after error...`);
        await sleep(BASE_RATE_LIMIT_DELAY * 2);
        // Don't increment page, retry the same page
        continue;
      }
      throw error;
    }
  }
  
  return allPatients;
}

export async function submitAssessment(
  submission: AssessmentSubmission
): Promise<SubmissionResponse> {
  const url = `${API_BASE_URL}/submit-assessment`;
  
  const options: RequestInit = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify(submission),
  };
  
  return fetchWithRetry<SubmissionResponse>(url, options);
}
