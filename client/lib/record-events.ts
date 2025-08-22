/**
 * Record events utility for dashboard updates
 * This utility emits events when records are created, updated, or deleted
 * The dashboard will automatically update when these events are fired
 */

interface RecordEventData {
  id?: string;
  [key: string]: any;
}

export type RecordEventType = 
  | 'patient_created'
  | 'patient_updated'
  | 'consultation_created'
  | 'consultation_completed'
  | 'payment_received'
  | 'payment_updated'
  | 'order_created'
  | 'order_updated'
  | 'insurance_claim_created'
  | 'insurance_claim_processed'
  | 'prescription_created'
  | 'exam_completed';

class RecordEventEmitter {
  private static instance: RecordEventEmitter;

  static getInstance(): RecordEventEmitter {
    if (!RecordEventEmitter.instance) {
      RecordEventEmitter.instance = new RecordEventEmitter();
    }
    return RecordEventEmitter.instance;
  }

  /**
   * Emit a record event that will update the dashboard
   */
  emit(type: RecordEventType, data: RecordEventData): void {
    // Convert specific types to dashboard-compatible events
    const dashboardEventType = this.mapToDashboardEvent(type);
    
    if (dashboardEventType) {
      const customEvent = new CustomEvent(dashboardEventType, {
        detail: {
          ...data,
          originalType: type,
          timestamp: new Date().toISOString()
        }
      });

      window.dispatchEvent(customEvent);
      
      console.log(`📊 Dashboard event emitted: ${dashboardEventType}`, data);
    }
  }

  /**
   * Map record event types to dashboard event types
   */
  private mapToDashboardEvent(type: RecordEventType): string | null {
    const eventMap: Record<RecordEventType, string | null> = {
      'patient_created': 'patientCreated',
      'patient_updated': null, // No dashboard update needed
      'consultation_created': null, // No immediate dashboard update
      'consultation_completed': 'consultationCompleted',
      'payment_received': 'paymentReceived',
      'payment_updated': 'paymentReceived',
      'order_created': null, // No immediate dashboard update
      'order_updated': 'orderUpdated',
      'insurance_claim_created': null, // No immediate dashboard update
      'insurance_claim_processed': 'insuranceProcessed',
      'prescription_created': null, // No dashboard update needed
      'exam_completed': 'consultationCompleted' // Treat as consultation completion
    };

    return eventMap[type];
  }

  /**
   * Emit multiple events at once
   */
  emitBatch(events: Array<{ type: RecordEventType; data: RecordEventData }>): void {
    events.forEach(({ type, data }) => {
      this.emit(type, data);
    });
  }
}

// Create singleton instance
export const recordEvents = RecordEventEmitter.getInstance();

// Convenience functions for common record operations
export const emitRecordEvent = (type: RecordEventType, data: RecordEventData) => {
  recordEvents.emit(type, data);
};

// Specific event emitters for common operations
export const emitPatientCreated = (patient: RecordEventData) => {
  recordEvents.emit('patient_created', patient);
};

export const emitConsultationCompleted = (consultation: RecordEventData) => {
  recordEvents.emit('consultation_completed', consultation);
};

export const emitPaymentReceived = (payment: RecordEventData) => {
  recordEvents.emit('payment_received', payment);
};

export const emitOrderUpdated = (order: RecordEventData) => {
  recordEvents.emit('order_updated', order);
};

export const emitInsuranceProcessed = (claim: RecordEventData) => {
  recordEvents.emit('insurance_claim_processed', claim);
};

// Higher-order function to wrap API calls with automatic event emission
export function withRecordEvent<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  eventType: RecordEventType,
  dataExtractor?: (result: any, ...args: any[]) => RecordEventData
): T {
  return (async (...args: any[]) => {
    try {
      const result = await fn(...args);
      
      // Extract data for the event
      const eventData = dataExtractor ? dataExtractor(result, ...args) : (result?.data || result);
      
      // Emit the event
      recordEvents.emit(eventType, eventData);
      
      return result;
    } catch (error) {
      // Don't emit event on error, just propagate the error
      throw error;
    }
  }) as T;
}

// Wrapper for fetch operations that automatically emit events
export async function fetchWithEvent(
  url: string,
  options: RequestInit,
  eventType: RecordEventType,
  dataExtractor?: (response: any) => RecordEventData
): Promise<Response> {
  const response = await fetch(url, options);
  
  if (response.ok) {
    try {
      const data = await response.clone().json();
      const eventData = dataExtractor ? dataExtractor(data) : data.data || data;
      recordEvents.emit(eventType, eventData);
    } catch (error) {
      console.warn('Failed to extract data for event emission:', error);
    }
  }
  
  return response;
}

// Auto-emit events for successful API responses
export function setupAutoEventEmission() {
  // Override the global fetch to automatically detect and emit events
  const originalFetch = window.fetch;
  
  window.fetch = async function(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const response = await originalFetch(input, init);
    
    // Only process successful POST/PUT/PATCH requests
    if (response.ok && init?.method && ['POST', 'PUT', 'PATCH'].includes(init.method.toUpperCase())) {
      try {
        const url = typeof input === 'string' ? input : input.toString();
        const eventType = detectEventTypeFromUrl(url, init.method);
        
        if (eventType) {
          const data = await response.clone().json();
          recordEvents.emit(eventType, data.data || data);
        }
      } catch (error) {
        // Silently fail - don't break the original request
        console.debug('Auto event emission failed:', error);
      }
    }
    
    return response;
  };
}

// Detect event type from API URL and method
function detectEventTypeFromUrl(url: string, method: string): RecordEventType | null {
  const method_upper = method.toUpperCase();
  
  // Patient endpoints
  if (url.includes('/api/patients') && method_upper === 'POST') {
    return 'patient_created';
  }
  
  // Payment endpoints
  if (url.includes('/api/payments') && ['POST', 'PUT', 'PATCH'].includes(method_upper)) {
    return 'payment_received';
  }
  
  // Consultation endpoints
  if (url.includes('/api/consultations')) {
    if (method_upper === 'POST') return 'consultation_created';
    if (method_upper === 'PUT' || method_upper === 'PATCH') return 'consultation_completed';
  }
  
  // Order endpoints
  if (url.includes('/api/orders') || url.includes('/api/lens-orders')) {
    if (method_upper === 'POST') return 'order_created';
    if (method_upper === 'PUT' || method_upper === 'PATCH') return 'order_updated';
  }
  
  // Insurance endpoints
  if (url.includes('/api/insurance')) {
    if (method_upper === 'POST') return 'insurance_claim_created';
    if (method_upper === 'PUT' || method_upper === 'PATCH') return 'insurance_claim_processed';
  }
  
  return null;
}

export default recordEvents;
