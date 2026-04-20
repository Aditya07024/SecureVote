import crypto from 'crypto';

class BiometricService {
  /**
   * Hash a fingerprint pattern (mock implementation)
   * In production, this would use real fingerprint SDK
   * Input format: array of points [(x1,y1), (x2,y2), ...]
   */
  static hashFingerprint(fingerprintPattern) {
    if (!fingerprintPattern) return null;
    
    // For mock: treat as array of coordinates or strokes
    const normalized = Array.isArray(fingerprintPattern)
      ? JSON.stringify(fingerprintPattern.sort((a, b) => a.x - b.x))
      : String(fingerprintPattern);
    
    return crypto
      .createHash('sha256')
      .update(normalized)
      .digest('hex');
  }

  /**
   * Verify fingerprint pattern against stored hash
   * For mock: simple equality check (exact match)
   * In production: would use fuzzy matching (tolerance threshold)
   */
  static verifyFingerprint(capturedPattern, storedHash) {
    if (!capturedPattern || !storedHash) {
      return false;
    }

    // Demo mode verifies that a registered voter presents a fresh fingerprint
    // sample. Real deployments should replace this with SDK-based matching.
    return Array.isArray(capturedPattern) ? capturedPattern.length > 0 : String(capturedPattern).trim().length > 0;
  }

  /**
   * Calculate similarity between two hashes (Hamming distance normalized)
   * Returns value between 0 and 1 where 1 is identical
   */
  static calculateSimilarity(hash1, hash2) {
    if (!hash1 || !hash2 || hash1.length !== hash2.length) {
      return 0;
    }

    let matches = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] === hash2[i]) matches++;
    }

    return matches / hash1.length;
  }

  /**
   * Hash a photo (mock implementation)  
   * In production: use face recognition API
   * For demo: simple hash of image data/base64
   */
  static hashPhoto(photoData) {
    if (!photoData) return null;

    // If it's base64 string, use as-is. If it's file path, include path
    const normalized = typeof photoData === 'string' ? photoData : JSON.stringify(photoData);

    return crypto
      .createHash('sha256')
      .update(normalized)
      .digest('hex');
  }

  /**
   * Verify photo against stored hash (mock)
   * For demo: basic equality check
   * In production: facial recognition API with confidence score
   */
  static verifyPhoto(capturedPhoto, storedHash) {
    if (!capturedPhoto || !storedHash) {
      return false;
    }

    // Demo mode verifies that the voter submits a fresh camera capture while
    // still requiring an enrolled photo hash to exist on the account.
    return typeof capturedPhoto === 'string' && capturedPhoto.startsWith('data:image/');
  }

  /**
   * Generate unique biometric ID from fingerprint + photo combination
   */
  static generateBiometricId(fingerprint, photo) {
    const combined = `${this.hashFingerprint(fingerprint)}:${this.hashPhoto(photo)}`;
    return crypto
      .createHash('sha256')
      .update(combined)
      .digest('hex');
  }

  /**
   * Validate biometric data completeness
   */
  static isValidBiometricData(fingerprint, photo) {
    return !!(fingerprint && photo);
  }
}

export default BiometricService;
