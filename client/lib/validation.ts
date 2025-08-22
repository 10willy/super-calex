/**
 * Validation utilities for CALEX'OPTIC - Cameroon
 */

// Cameroonian phone number validation
export const validateCameroonianPhone = (phone: string): boolean => {
  // Remove all spaces and special characters
  const cleanPhone = phone.replace(/[\s-()]/g, '');
  
  // Check if it's a valid Cameroonian phone number
  // Format: +237 followed by 9 digits (6XXXXXXXX or 7XXXXXXXX)
  const cameroonianPhoneRegex = /^\+237[67]\d{8}$/;
  
  return cameroonianPhoneRegex.test(cleanPhone);
};

// Format phone number to display format
export const formatCameroonianPhone = (phone: string): string => {
  const cleanPhone = phone.replace(/[\s-()]/g, '');
  
  if (cleanPhone.startsWith('+237') && cleanPhone.length === 13) {
    // Format: +237 6 XX XX XX XX
    return `${cleanPhone.slice(0, 4)} ${cleanPhone.slice(4, 5)} ${cleanPhone.slice(5, 7)} ${cleanPhone.slice(7, 9)} ${cleanPhone.slice(9, 11)} ${cleanPhone.slice(11, 13)}`;
  }
  
  return phone; // Return original if not valid format
};

// List of predefined Cameroonian cities
export const CAMEROON_CITIES = [
  'YAOUNDÉ',
  'DOUALA', 
  'BAFOUSSAM',
  'KRIBI'
] as const;

export type CameroonCity = typeof CAMEROON_CITIES[number];

// Validate if city is in the predefined list
export const validateCity = (city: string): boolean => {
  return CAMEROON_CITIES.includes(city as CameroonCity);
};

// Phone number formatting for input
export const formatPhoneInput = (value: string): string => {
  // Remove all non-digit characters except +
  let cleaned = value.replace(/[^\d+]/g, '');
  
  // Ensure it starts with +237
  if (!cleaned.startsWith('+237')) {
    if (cleaned.startsWith('237')) {
      cleaned = '+' + cleaned;
    } else if (cleaned.startsWith('+')) {
      cleaned = '+237';
    } else if (cleaned.length > 0) {
      cleaned = '+237' + cleaned;
    } else {
      return '+237 ';
    }
  }
  
  // Format as +237 6 XX XX XX XX
  if (cleaned.length > 4) {
    const countryCode = cleaned.slice(0, 4); // +237
    const remaining = cleaned.slice(4);
    
    let formatted = countryCode + ' ';
    
    for (let i = 0; i < remaining.length && i < 9; i++) {
      if (i === 1 || i === 3 || i === 5 || i === 7) {
        formatted += ' ';
      }
      formatted += remaining[i];
    }
    
    return formatted;
  }
  
  return cleaned + ' ';
};
