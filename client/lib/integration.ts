import type { 
  Prospect, 
  Patient, 
  Consultation, 
  Payment, 
  SalesActivity,
  ProspectConversion,
  RevenueAttribution,
  WorkflowIntegration,
  WorkflowAutomation
} from '@shared/api';

export class IntegrationService {
  private static instance: IntegrationService;
  private integrations: WorkflowIntegration[] = [];
  private conversions: ProspectConversion[] = [];
  private attributions: RevenueAttribution[] = [];
  private automations: WorkflowAutomation[] = [];

  static getInstance(): IntegrationService {
    if (!IntegrationService.instance) {
      IntegrationService.instance = new IntegrationService();
    }
    return IntegrationService.instance;
  }

  // Prospect to Patient Conversion
  async convertProspectToPatient(
    prospect: Prospect, 
    additionalPatientData?: Partial<Patient>
  ): Promise<{ patient: Patient; conversion: ProspectConversion }> {
    
    // Create patient record from prospect
    const patient: Patient = {
      id: Date.now().toString(),
      firstName: prospect.clientName.split(' ')[0] || prospect.clientName,
      lastName: prospect.clientName.split(' ').slice(1).join(' ') || '',
      email: additionalPatientData?.email,
      phone: prospect.phone,
      city: additionalPatientData?.city || 'YAOUNDÉ',
      isInsured: !!prospect.insurance,
      acquisitionSource: 'prospect_conversion',
      prospectId: prospect.id,
      salesRepId: prospect.commercialId,
      conversionDate: new Date(),
      customerLifetimeValue: prospect.estimatedValue,
      totalRevenue: 0,
      ...additionalPatientData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Create conversion record
    const conversion: ProspectConversion = {
      id: Date.now().toString(),
      prospectId: prospect.id,
      patientId: patient.id,
      conversionType: 'direct_patient',
      conversionDate: new Date(),
      salesRepId: prospect.commercialId,
      estimatedValue: prospect.estimatedValue,
      status: 'completed',
      nextSteps: ['Schedule initial consultation', 'Complete medical history'],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Create integration record
    const integration: WorkflowIntegration = {
      id: Date.now().toString(),
      sourceModule: 'prospects',
      targetModule: 'patients',
      sourceRecordId: prospect.id,
      targetRecordId: patient.id,
      integrationType: 'conversion',
      status: 'completed',
      metadata: {
        conversionType: 'prospect_to_patient',
        salesRep: prospect.commercialId,
        estimatedValue: prospect.estimatedValue
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Store records
    this.conversions.push(conversion);
    this.integrations.push(integration);

    return { patient, conversion };
  }

  // Revenue Attribution
  async attributeRevenue(
    payment: Payment,
    salesActivity?: SalesActivity,
    prospect?: Prospect
  ): Promise<RevenueAttribution[]> {
    const attributions: RevenueAttribution[] = [];

    // Direct sales activity attribution
    if (salesActivity && salesActivity.outcome === 'successful') {
      const directAttribution: RevenueAttribution = {
        id: Date.now().toString(),
        salesActivityId: salesActivity.id,
        prospectId: salesActivity.prospectId,
        paymentId: payment.id,
        salesRepId: salesActivity.salesRepId,
        attributionPercentage: 100,
        attributedAmount: payment.amountPaid,
        attributionReason: 'direct_sale',
        attributionDate: new Date(),
        verificationStatus: 'verified',
        createdAt: new Date(),
      };
      attributions.push(directAttribution);
    }

    // Prospect conversion attribution
    if (prospect && prospect.commercialId && !salesActivity) {
      const conversionAttribution: RevenueAttribution = {
        id: (Date.now() + 1).toString(),
        prospectId: prospect.id,
        paymentId: payment.id,
        salesRepId: prospect.commercialId,
        attributionPercentage: 80, // 80% for prospect conversion without direct activity
        attributedAmount: payment.amountPaid * 0.8,
        attributionReason: 'prospect_conversion',
        attributionDate: new Date(),
        verificationStatus: 'verified',
        createdAt: new Date(),
      };
      attributions.push(conversionAttribution);
    }

    // Store attributions
    this.attributions.push(...attributions);

    return attributions;
  }

  // Workflow Automation
  async triggerWorkflow(
    triggerModule: string,
    triggerEvent: string,
    recordData: any
  ): Promise<void> {
    const applicableWorkflows = this.automations.filter(
      workflow => 
        workflow.isActive && 
        workflow.triggerModule === triggerModule && 
        workflow.triggerEvent === triggerEvent
    );

    for (const workflow of applicableWorkflows) {
      if (this.evaluateConditions(workflow.conditions, recordData)) {
        await this.executeWorkflowActions(workflow.actions, recordData);
        
        // Update execution count
        workflow.executionCount++;
        workflow.lastExecuted = new Date();
      }
    }
  }

  private evaluateConditions(conditions: any[], recordData: any): boolean {
    return conditions.every(condition => {
      const value = this.getNestedProperty(recordData, condition.field);
      
      switch (condition.operator) {
        case 'equals':
          return value === condition.value;
        case 'not_equals':
          return value !== condition.value;
        case 'greater_than':
          return Number(value) > Number(condition.value);
        case 'less_than':
          return Number(value) < Number(condition.value);
        case 'contains':
          return String(value).includes(String(condition.value));
        case 'exists':
          return value !== undefined && value !== null;
        default:
          return false;
      }
    });
  }

  private async executeWorkflowActions(actions: any[], recordData: any): Promise<void> {
    for (const action of actions) {
      switch (action.type) {
        case 'create_record':
          await this.createAutomatedRecord(action.module, action.parameters, recordData);
          break;
        case 'update_record':
          await this.updateAutomatedRecord(action.module, action.parameters, recordData);
          break;
        case 'send_notification':
          await this.sendAutomatedNotification(action.parameters, recordData);
          break;
        case 'trigger_integration':
          await this.triggerIntegration(action.parameters, recordData);
          break;
      }
    }
  }

  private async createAutomatedRecord(module: string, parameters: any, recordData: any): Promise<void> {
    // Implementation would depend on specific module
    console.log(`Creating automated ${module} record:`, parameters, recordData);
  }

  private async updateAutomatedRecord(module: string, parameters: any, recordData: any): Promise<void> {
    // Implementation would depend on specific module
    console.log(`Updating automated ${module} record:`, parameters, recordData);
  }

  private async sendAutomatedNotification(parameters: any, recordData: any): Promise<void> {
    // Implementation would send notifications
    console.log('Sending automated notification:', parameters, recordData);
  }

  private async triggerIntegration(parameters: any, recordData: any): Promise<void> {
    // Implementation would trigger other integrations
    console.log('Triggering integration:', parameters, recordData);
  }

  private getNestedProperty(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  // Cross-module queries
  async getProspectConversions(salesRepId?: string, dateRange?: { start: Date; end: Date }): Promise<ProspectConversion[]> {
    let conversions = this.conversions;

    if (salesRepId) {
      conversions = conversions.filter(c => c.salesRepId === salesRepId);
    }

    if (dateRange) {
      conversions = conversions.filter(c => 
        c.conversionDate >= dateRange.start && c.conversionDate <= dateRange.end
      );
    }

    return conversions;
  }

  async getRevenueAttributions(salesRepId?: string, dateRange?: { start: Date; end: Date }): Promise<RevenueAttribution[]> {
    let attributions = this.attributions;

    if (salesRepId) {
      attributions = attributions.filter(a => a.salesRepId === salesRepId);
    }

    if (dateRange) {
      attributions = attributions.filter(a => 
        a.attributionDate >= dateRange.start && a.attributionDate <= dateRange.end
      );
    }

    return attributions;
  }

  async getSalesRepPerformanceWithRevenue(salesRepId: string): Promise<{
    totalAttributedRevenue: number;
    conversionCount: number;
    averageConversionValue: number;
    attributionAccuracy: number;
  }> {
    const attributions = await this.getRevenueAttributions(salesRepId);
    const conversions = await this.getProspectConversions(salesRepId);

    const totalAttributedRevenue = attributions.reduce((sum, a) => sum + a.attributedAmount, 0);
    const conversionCount = conversions.length;
    const averageConversionValue = conversionCount > 0 ? totalAttributedRevenue / conversionCount : 0;
    const attributionAccuracy = attributions.filter(a => a.verificationStatus === 'verified').length / Math.max(attributions.length, 1) * 100;

    return {
      totalAttributedRevenue,
      conversionCount,
      averageConversionValue,
      attributionAccuracy
    };
  }

  // Initialize default workflows
  initializeDefaultWorkflows(): void {
    const defaultWorkflows: WorkflowAutomation[] = [
      {
        id: 'prospect-completion-workflow',
        name: 'Prospect Completion Follow-up',
        triggerModule: 'prospects',
        triggerEvent: 'status_updated',
        conditions: [
          { field: 'status', operator: 'equals', value: 'completed' }
        ],
        actions: [
          {
            type: 'trigger_integration',
            module: 'patients',
            parameters: { action: 'suggest_conversion' }
          },
          {
            type: 'send_notification',
            module: 'notifications',
            parameters: { 
              type: 'conversion_opportunity',
              title: 'Prospect Ready for Conversion',
              message: 'Prospect completed appointment - ready for patient conversion'
            }
          }
        ],
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'payment-revenue-attribution',
        name: 'Automatic Revenue Attribution',
        triggerModule: 'payments',
        triggerEvent: 'payment_completed',
        conditions: [
          { field: 'status', operator: 'equals', value: 'completed' },
          { field: 'prospectId', operator: 'exists', value: true }
        ],
        actions: [
          {
            type: 'trigger_integration',
            module: 'sales',
            parameters: { action: 'attribute_revenue' }
          }
        ],
        isActive: true,
        executionCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    this.automations.push(...defaultWorkflows);
  }

  // Get integration status for dashboard
  getIntegrationStats(): {
    totalConversions: number;
    totalAttributedRevenue: number;
    activeWorkflows: number;
    pendingIntegrations: number;
  } {
    return {
      totalConversions: this.conversions.length,
      totalAttributedRevenue: this.attributions.reduce((sum, a) => sum + a.attributedAmount, 0),
      activeWorkflows: this.automations.filter(w => w.isActive).length,
      pendingIntegrations: this.integrations.filter(i => i.status === 'pending').length
    };
  }
}

// Export singleton instance
export const integrationService = IntegrationService.getInstance();

// Utility functions
export const formatCurrency = (amount: number): string => {
  return `${amount.toLocaleString('fr-FR')} FCFA`;
};

export const calculateConversionRate = (conversions: number, totalProspects: number): number => {
  return totalProspects > 0 ? (conversions / totalProspects) * 100 : 0;
};

export const getConversionStatusColor = (status: string): string => {
  switch (status) {
    case 'completed':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'in_progress':
      return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'cancelled':
      return 'text-red-600 bg-red-50 border-red-200';
    default:
      return 'text-slate-600 bg-slate-50 border-slate-200';
  }
};
