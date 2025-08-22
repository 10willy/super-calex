-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `first_name` VARCHAR(191) NOT NULL,
    `last_name` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `role` ENUM('admin', 'commercial', 'receptionist', 'doctor', 'cashier', 'technician', 'insurance_manager', 'accountant') NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `patients` (
    `id` VARCHAR(191) NOT NULL,
    `first_name` VARCHAR(191) NOT NULL,
    `last_name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NOT NULL,
    `date_of_birth` DATETIME(3) NULL,
    `age` INTEGER NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NOT NULL,
    `neighborhood` VARCHAR(191) NULL,
    `is_insured` BOOLEAN NOT NULL DEFAULT false,
    `prospect_id` VARCHAR(191) NULL,
    `sales_rep_id` VARCHAR(191) NULL,
    `conversion_date` DATETIME(3) NULL,
    `acquisition_source` ENUM('direct', 'prospect_conversion', 'referral', 'walk_in', 'online') NOT NULL DEFAULT 'direct',
    `company` VARCHAR(191) NULL,
    `observations` TEXT NULL,
    `customer_lifetime_value` DECIMAL(10, 2) NULL,
    `total_revenue` DECIMAL(10, 2) NULL,
    `last_visit_date` DATETIME(3) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `insurance_info` (
    `id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NOT NULL,
    `company` VARCHAR(191) NOT NULL,
    `policy_number` VARCHAR(191) NULL,
    `membership_number` VARCHAR(191) NOT NULL,
    `principal_insured_name` VARCHAR(191) NOT NULL,
    `expiry_date` DATETIME(3) NULL,
    `coverage_details` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `insurance_info_patient_id_key`(`patient_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prospects` (
    `id` VARCHAR(191) NOT NULL,
    `client_name` VARCHAR(191) NOT NULL,
    `commercial_id` VARCHAR(191) NOT NULL,
    `company` VARCHAR(191) NULL,
    `insurance` VARCHAR(191) NULL,
    `appointment_date` DATETIME(3) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `observations` TEXT NULL,
    `status` ENUM('scheduled', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'scheduled',
    `estimated_value` DECIMAL(10, 2) NULL,
    `follow_up_required` BOOLEAN NOT NULL DEFAULT false,
    `last_contact_date` DATETIME(3) NULL,
    `is_converted` BOOLEAN NOT NULL DEFAULT false,
    `converted_patient_id` VARCHAR(191) NULL,
    `conversion_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `consultations` (
    `id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NOT NULL,
    `doctor_id` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `medical_notes` TEXT NOT NULL,
    `status` ENUM('scheduled', 'in_progress', 'completed') NOT NULL DEFAULT 'scheduled',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prescriptions` (
    `id` VARCHAR(191) NOT NULL,
    `consultation_id` VARCHAR(191) NOT NULL,
    `right_sphere` DECIMAL(4, 2) NULL,
    `right_cylinder` DECIMAL(4, 2) NULL,
    `right_axis` INTEGER NULL,
    `right_addition` DECIMAL(4, 2) NULL,
    `right_prism` DECIMAL(4, 2) NULL,
    `right_base` VARCHAR(191) NULL,
    `left_sphere` DECIMAL(4, 2) NULL,
    `left_cylinder` DECIMAL(4, 2) NULL,
    `left_axis` INTEGER NULL,
    `left_addition` DECIMAL(4, 2) NULL,
    `left_prism` DECIMAL(4, 2) NULL,
    `left_base` VARCHAR(191) NULL,
    `frame_type` VARCHAR(191) NULL,
    `lens_type` VARCHAR(191) NULL,
    `special_notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `prescriptions_consultation_id_key`(`consultation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `exams` (
    `id` VARCHAR(191) NOT NULL,
    `consultation_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `cost` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('ordered', 'completed', 'paid') NOT NULL DEFAULT 'ordered',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `amount_paid` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `remaining_amount` DECIMAL(10, 2) NOT NULL,
    `type` ENUM('consultation', 'exam', 'glasses', 'external_prescription') NOT NULL,
    `status` ENUM('pending', 'partial', 'completed') NOT NULL DEFAULT 'pending',
    `receipt_url` VARCHAR(191) NULL,
    `payment_date` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `insurance_claims` (
    `id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NOT NULL,
    `consultation_id` VARCHAR(191) NOT NULL,
    `proforma_url` VARCHAR(191) NOT NULL,
    `coverage_amount` DECIMAL(10, 2) NULL,
    `approval_number` VARCHAR(191) NULL,
    `status` ENUM('submitted', 'approved', 'rejected', 'processing') NOT NULL DEFAULT 'submitted',
    `submitted_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_date` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `suppliers` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `contact` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `specialties` JSON NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lens_orders` (
    `id` VARCHAR(191) NOT NULL,
    `prescription_id` VARCHAR(191) NOT NULL,
    `supplier_id` VARCHAR(191) NOT NULL,
    `order_date` DATETIME(3) NOT NULL,
    `expected_delivery` DATETIME(3) NULL,
    `received_date` DATETIME(3) NULL,
    `cost` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('ordered', 'in_production', 'shipped', 'received', 'verified', 'mounted', 'ready') NOT NULL DEFAULT 'ordered',
    `tracking_number` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `technician_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales_activities` (
    `id` VARCHAR(191) NOT NULL,
    `sales_rep_id` VARCHAR(191) NOT NULL,
    `prospect_id` VARCHAR(191) NULL,
    `activityType` ENUM('call', 'email', 'meeting', 'follow_up', 'demo', 'proposal', 'closure') NOT NULL,
    `description` TEXT NOT NULL,
    `duration` INTEGER NULL,
    `outcome` ENUM('successful', 'unsuccessful', 'pending', 'rescheduled') NOT NULL,
    `next_action` TEXT NULL,
    `scheduled_date` DATETIME(3) NULL,
    `completed_date` DATETIME(3) NOT NULL,
    `revenue` DECIMAL(10, 2) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `revenue_attributions` (
    `id` VARCHAR(191) NOT NULL,
    `sales_activity_id` VARCHAR(191) NULL,
    `prospect_id` VARCHAR(191) NULL,
    `patient_id` VARCHAR(191) NULL,
    `consultation_id` VARCHAR(191) NULL,
    `payment_id` VARCHAR(191) NOT NULL,
    `sales_rep_id` VARCHAR(191) NOT NULL,
    `attribution_percentage` DECIMAL(5, 2) NOT NULL,
    `attributed_amount` DECIMAL(10, 2) NOT NULL,
    `attribution_reason` ENUM('direct_sale', 'prospect_conversion', 'follow_up', 'referral') NOT NULL,
    `attribution_date` DATETIME(3) NOT NULL,
    `verification_status` ENUM('pending', 'verified', 'disputed') NOT NULL DEFAULT 'pending',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `prospect_conversions` (
    `id` VARCHAR(191) NOT NULL,
    `prospect_id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NULL,
    `consultation_id` VARCHAR(191) NULL,
    `payment_id` VARCHAR(191) NULL,
    `conversion_type` ENUM('direct_patient', 'consultation_booked', 'payment_received', 'full_workflow') NOT NULL,
    `conversion_date` DATETIME(3) NOT NULL,
    `sales_rep_id` VARCHAR(191) NOT NULL,
    `estimated_value` DECIMAL(10, 2) NULL,
    `actual_value` DECIMAL(10, 2) NULL,
    `conversion_notes` TEXT NULL,
    `status` ENUM('initiated', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'initiated',
    `next_steps` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `prospect_conversions_prospect_id_key`(`prospect_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `patients` ADD CONSTRAINT `patients_sales_rep_id_fkey` FOREIGN KEY (`sales_rep_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `insurance_info` ADD CONSTRAINT `insurance_info_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospects` ADD CONSTRAINT `prospects_commercial_id_fkey` FOREIGN KEY (`commercial_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `consultations` ADD CONSTRAINT `consultations_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `consultations` ADD CONSTRAINT `consultations_doctor_id_fkey` FOREIGN KEY (`doctor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prescriptions` ADD CONSTRAINT `prescriptions_consultation_id_fkey` FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `exams` ADD CONSTRAINT `exams_consultation_id_fkey` FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `insurance_claims` ADD CONSTRAINT `insurance_claims_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `insurance_claims` ADD CONSTRAINT `insurance_claims_consultation_id_fkey` FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lens_orders` ADD CONSTRAINT `lens_orders_prescription_id_fkey` FOREIGN KEY (`prescription_id`) REFERENCES `prescriptions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lens_orders` ADD CONSTRAINT `lens_orders_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lens_orders` ADD CONSTRAINT `lens_orders_technician_id_fkey` FOREIGN KEY (`technician_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_activities` ADD CONSTRAINT `sales_activities_sales_rep_id_fkey` FOREIGN KEY (`sales_rep_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales_activities` ADD CONSTRAINT `sales_activities_prospect_id_fkey` FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_sales_activity_id_fkey` FOREIGN KEY (`sales_activity_id`) REFERENCES `sales_activities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_prospect_id_fkey` FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_consultation_id_fkey` FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `revenue_attributions` ADD CONSTRAINT `revenue_attributions_sales_rep_id_fkey` FOREIGN KEY (`sales_rep_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospect_conversions` ADD CONSTRAINT `prospect_conversions_prospect_id_fkey` FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospect_conversions` ADD CONSTRAINT `prospect_conversions_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospect_conversions` ADD CONSTRAINT `prospect_conversions_consultation_id_fkey` FOREIGN KEY (`consultation_id`) REFERENCES `consultations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospect_conversions` ADD CONSTRAINT `prospect_conversions_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `prospect_conversions` ADD CONSTRAINT `prospect_conversions_sales_rep_id_fkey` FOREIGN KEY (`sales_rep_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
