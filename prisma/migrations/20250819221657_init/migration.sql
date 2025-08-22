-- AlterTable
ALTER TABLE `insurance_info` ADD COLUMN `employer_company` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `prospects` MODIFY `status` ENUM('prospect', 'scheduled', 'in_consultation', 'completed', 'quoted', 'ordered', 'in_production', 'ready', 'delivered', 'cancelled', 'no_show') NOT NULL DEFAULT 'scheduled';

-- CreateTable
CREATE TABLE `patient_workflow_steps` (
    `id` VARCHAR(191) NOT NULL,
    `patient_id` VARCHAR(191) NOT NULL,
    `step` ENUM('patient_created', 'consultation_scheduled', 'consultation_completed', 'prescription_created', 'prescription_validated', 'lens_order_created', 'lens_order_received', 'glasses_ready', 'payment_initiated', 'payment_completed', 'patient_notified', 'glasses_delivered') NOT NULL,
    `status` ENUM('pending', 'in_progress', 'completed', 'blocked', 'cancelled') NOT NULL DEFAULT 'pending',
    `notes` TEXT NULL,
    `metadata` JSON NULL,
    `performed_by` VARCHAR(191) NULL,
    `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `commercial_performances` (
    `id` VARCHAR(191) NOT NULL,
    `commercial_id` VARCHAR(191) NOT NULL,
    `month` INTEGER NOT NULL,
    `year` INTEGER NOT NULL,
    `total_prospects` INTEGER NOT NULL DEFAULT 0,
    `scheduled_meetings` INTEGER NOT NULL DEFAULT 0,
    `completed_consultations` INTEGER NOT NULL DEFAULT 0,
    `quotes_generated` INTEGER NOT NULL DEFAULT 0,
    `orders_received` INTEGER NOT NULL DEFAULT 0,
    `delivered_orders` INTEGER NOT NULL DEFAULT 0,
    `total_quoted_value` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `total_ordered_value` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `total_delivered_value` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `commission` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `meeting_conversion_rate` DECIMAL(5, 2) NULL,
    `consultation_conversion_rate` DECIMAL(5, 2) NULL,
    `order_conversion_rate` DECIMAL(5, 2) NULL,
    `delivery_completion_rate` DECIMAL(5, 2) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `commercial_performances_commercial_id_month_year_key`(`commercial_id`, `month`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_tracking` (
    `id` VARCHAR(191) NOT NULL,
    `prospect_id` VARCHAR(191) NOT NULL,
    `order_number` VARCHAR(191) NULL,
    `quoted_amount` DECIMAL(10, 2) NULL,
    `ordered_amount` DECIMAL(10, 2) NULL,
    `quoted_date` DATETIME(3) NULL,
    `ordered_date` DATETIME(3) NULL,
    `production_date` DATETIME(3) NULL,
    `ready_date` DATETIME(3) NULL,
    `delivered_date` DATETIME(3) NULL,
    `frame_type` VARCHAR(191) NULL,
    `lens_type` VARCHAR(191) NULL,
    `prescription` JSON NULL,
    `special_requests` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `order_tracking_prospect_id_key`(`prospect_id`),
    UNIQUE INDEX `order_tracking_order_number_key`(`order_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `archived_reports` (
    `id` VARCHAR(191) NOT NULL,
    `report_id` VARCHAR(191) NOT NULL,
    `report_type` VARCHAR(191) NOT NULL,
    `period_month` INTEGER NOT NULL,
    `period_year` INTEGER NOT NULL,
    `file_path` VARCHAR(191) NOT NULL,
    `archive_date` DATETIME(3) NOT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `archived_reports_report_id_key`(`report_id`),
    INDEX `archived_reports_report_type_period_year_period_month_idx`(`report_type`, `period_year`, `period_month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `patient_workflow_steps` ADD CONSTRAINT `patient_workflow_steps_patient_id_fkey` FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `patient_workflow_steps` ADD CONSTRAINT `patient_workflow_steps_performed_by_fkey` FOREIGN KEY (`performed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `commercial_performances` ADD CONSTRAINT `commercial_performances_commercial_id_fkey` FOREIGN KEY (`commercial_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_tracking` ADD CONSTRAINT `order_tracking_prospect_id_fkey` FOREIGN KEY (`prospect_id`) REFERENCES `prospects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
