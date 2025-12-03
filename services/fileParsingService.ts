/**
 * File Parsing Service
 * Handles parsing of various file formats (PDF, text) for transcript uploads
 */

// PDF parsing will be done server-side or via browser APIs
// For now, we'll create a flexible interface

export interface ParsedTranscript {
  text: string;
  metadata?: {
    fileName: string;
    fileType: string;
    size: number;
  };
}

/**
 * Parse text file content
 */
export const parseTextFile = async (file: File): Promise<ParsedTranscript> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const text = e.target?.result as string;
      resolve({
        text: text,
        metadata: {
          fileName: file.name,
          fileType: file.type,
          size: file.size,
        },
      });
    };

    reader.onerror = () => {
      reject(new Error('Failed to read text file'));
    };

    reader.readAsText(file);
  });
};

/**
 * Parse PDF file content
 * Note: pdf-parse is a Node.js library. For browser, we'll use an alternative approach
 */
export const parsePDFFile = async (file: File): Promise<ParsedTranscript> => {
  try {
    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // For browser-based PDF parsing, we'll use a simpler approach
    // In production, consider using pdf.js or a server-side solution

    // For now, we'll extract text using a basic approach
    // This is a simplified version - in production, use a proper PDF parsing library
    const text = await extractTextFromPDF(uint8Array);

    return {
      text: text,
      metadata: {
        fileName: file.name,
        fileType: file.type,
        size: file.size,
      },
    };
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error('Failed to parse PDF file. Please ensure the file is not encrypted.');
  }
};

/**
 * Basic PDF text extraction
 * This is a simplified implementation - consider using pdf.js for production
 */
const extractTextFromPDF = async (data: Uint8Array): Promise<string> => {
  // Convert PDF to text
  // This is a placeholder - in production, use pdf.js or similar library

  try {
    // Use TextDecoder to extract text (basic approach)
    const decoder = new TextDecoder('utf-8');
    let text = decoder.decode(data);

    // Clean up PDF formatting characters
    text = text.replace(/[^\x20-\x7E\n]/g, ' ');
    text = text.replace(/\s+/g, ' ');

    return text.trim();
  } catch (error) {
    throw new Error('Unable to extract text from PDF');
  }
};

/**
 * Universal file parser - detects type and parses accordingly
 */
export const parseTranscriptFile = async (file: File): Promise<ParsedTranscript> => {
  const fileType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();

  if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
    return await parsePDFFile(file);
  } else if (fileType.includes('text') || fileName.endsWith('.txt')) {
    return await parseTextFile(file);
  } else {
    throw new Error('Unsupported file format. Please upload a PDF or text file.');
  }
};

/**
 * Convert audio file to base64 for API submission
 */
export const audioFileToBase64 = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result as string;
      // Remove data:audio/...;base64, prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };

    reader.onerror = () => {
      reject(new Error('Failed to read audio file'));
    };

    reader.readAsDataURL(file);
  });
};

/**
 * Validate file size (max 10MB for transcripts)
 */
export const validateFileSize = (file: File, maxSizeMB: number = 10): boolean => {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeBytes;
};

/**
 * Validate audio file format
 */
export const validateAudioFile = (file: File): boolean => {
  const validTypes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/mp4'];
  return validTypes.includes(file.type.toLowerCase());
};
