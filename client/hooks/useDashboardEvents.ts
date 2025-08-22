import { useCallback } from 'react';
import { 
  emitPatientCreated, 
  emitConsultationCompleted, 
  emitPaymentReceived, 
  emitOrderUpdated, 
  emitInsuranceProcessed,
  RecordEventType,
  emitRecordEvent
} from '@/lib/record-events';

/**
 * Hook to easily emit dashboard update events from any component
 */
export function useDashboardEvents() {
  const emitPatientEvent = useCallback((patient: any) => {
    emitPatientCreated({
      id: patient.id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      city: patient.city,
      phone: patient.phone,
      email: patient.email
    });
  }, []);

  const emitConsultationEvent = useCallback((consultation: any) => {
    emitConsultationCompleted({
      id: consultation.id,
      patientName: consultation.patientName,
      date: consultation.date,
      status: consultation.status
    });
  }, []);

  const emitPaymentEvent = useCallback((payment: any) => {
    emitPaymentReceived({
      id: payment.id,
      amount: payment.amount,
      type: payment.type,
      status: payment.status,
      patientName: payment.patientName
    });
  }, []);

  const emitOrderEvent = useCallback((order: any) => {
    emitOrderUpdated({
      id: order.id,
      status: order.status,
      type: order.type,
      patientName: order.patientName
    });
  }, []);

  const emitInsuranceEvent = useCallback((claim: any) => {
    emitInsuranceProcessed({
      id: claim.id,
      status: claim.status,
      patientName: claim.patientName,
      company: claim.company
    });
  }, []);

  const emitCustomEvent = useCallback((type: RecordEventType, data: any) => {
    emitRecordEvent(type, data);
  }, []);

  // Wrapper function to automatically emit events after successful API calls
  const withDashboardUpdate = useCallback(
    <T extends (...args: any[]) => Promise<any>>(
      apiCall: T,
      eventType: RecordEventType,
      dataExtractor?: (result: any, ...args: any[]) => any
    ): T => {
      return (async (...args: any[]) => {
        try {
          const result = await apiCall(...args);
          
          if (result && (result.success !== false)) {
            const eventData = dataExtractor ? dataExtractor(result, ...args) : result.data || result;
            emitCustomEvent(eventType, eventData);
          }
          
          return result;
        } catch (error) {
          // Don't emit event on error, just propagate
          throw error;
        }
      }) as T;
    },
    [emitCustomEvent]
  );

  return {
    emitPatientEvent,
    emitConsultationEvent,
    emitPaymentEvent,
    emitOrderEvent,
    emitInsuranceEvent,
    emitCustomEvent,
    withDashboardUpdate
  };
}

export default useDashboardEvents;
