# CALEX'OPTIC Database Schema

## Database Design for Optical Medical Cabinet Management System

### Core Tables

#### 1. Users Table
```sql
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'commercial', 'receptionist', 'doctor', 'cashier', 'technician', 'insurance_manager', 'accountant') NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 2. Patients Table
```sql
CREATE TABLE patients (
    id VARCHAR(36) PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20) NOT NULL,
    date_of_birth DATE,
    age INT,
    address TEXT,
    city VARCHAR(100) NOT NULL,
    neighborhood VARCHAR(100),
    is_insured BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_phone (phone),
    INDEX idx_name (last_name, first_name)
);
```

#### 3. Insurance Information Table
```sql
CREATE TABLE insurance_info (
    id VARCHAR(36) PRIMARY KEY,
    patient_id VARCHAR(36) NOT NULL,
    company VARCHAR(200) NOT NULL,
    policy_number VARCHAR(100),
    membership_number VARCHAR(100) NOT NULL,
    principal_insured_name VARCHAR(200) NOT NULL,
    expiry_date DATE,
    coverage_details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
```

#### 4. Commercial Prospects Table
```sql
CREATE TABLE prospects (
    id VARCHAR(36) PRIMARY KEY,
    client_name VARCHAR(200) NOT NULL,
    commercial_id VARCHAR(36) NOT NULL,
    company VARCHAR(200),
    insurance VARCHAR(200),
    appointment_date DATETIME NOT NULL,
    phone VARCHAR(20) NOT NULL,
    observations TEXT,
    status ENUM('scheduled', 'completed', 'cancelled', 'no_show') DEFAULT 'scheduled',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (commercial_id) REFERENCES users(id),
    INDEX idx_appointment_date (appointment_date),
    INDEX idx_commercial (commercial_id)
);
```

#### 5. Medical Consultations Table
```sql
CREATE TABLE consultations (
    id VARCHAR(36) PRIMARY KEY,
    patient_id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    date DATETIME NOT NULL,
    medical_notes TEXT NOT NULL,
    status ENUM('scheduled', 'in_progress', 'completed') DEFAULT 'scheduled',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id) REFERENCES users(id),
    INDEX idx_patient (patient_id),
    INDEX idx_doctor (doctor_id),
    INDEX idx_date (date)
);
```

#### 6. Prescriptions Table
```sql
CREATE TABLE prescriptions (
    id VARCHAR(36) PRIMARY KEY,
    consultation_id VARCHAR(36) NOT NULL,
    
    -- Right Eye Data
    right_sphere DECIMAL(4,2),
    right_cylinder DECIMAL(4,2),
    right_axis INT,
    right_addition DECIMAL(4,2),
    right_prism DECIMAL(4,2),
    right_base VARCHAR(10),
    
    -- Left Eye Data
    left_sphere DECIMAL(4,2),
    left_cylinder DECIMAL(4,2),
    left_axis INT,
    left_addition DECIMAL(4,2),
    left_prism DECIMAL(4,2),
    left_base VARCHAR(10),
    
    frame_type VARCHAR(100),
    lens_type VARCHAR(100),
    special_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE
);
```

#### 7. Medical Exams Table
```sql
CREATE TABLE exams (
    id VARCHAR(36) PRIMARY KEY,
    consultation_id VARCHAR(36) NOT NULL,
    type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    cost DECIMAL(10,2) NOT NULL,
    status ENUM('ordered', 'completed', 'paid') DEFAULT 'ordered',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE
);
```

#### 8. Payments Table
```sql
CREATE TABLE payments (
    id VARCHAR(36) PRIMARY KEY,
    patient_id VARCHAR(36) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
    remaining_amount DECIMAL(10,2) NOT NULL,
    type ENUM('consultation', 'exam', 'glasses', 'external_prescription') NOT NULL,
    status ENUM('pending', 'partial', 'completed') DEFAULT 'pending',
    receipt_url VARCHAR(500),
    payment_date DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    INDEX idx_patient (patient_id),
    INDEX idx_status (status)
);
```

#### 9. Insurance Claims Table
```sql
CREATE TABLE insurance_claims (
    id VARCHAR(36) PRIMARY KEY,
    patient_id VARCHAR(36) NOT NULL,
    consultation_id VARCHAR(36) NOT NULL,
    proforma_url VARCHAR(500) NOT NULL,
    coverage_amount DECIMAL(10,2),
    approval_number VARCHAR(100),
    status ENUM('submitted', 'approved', 'rejected', 'processing') DEFAULT 'submitted',
    submitted_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    processed_date DATETIME,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE
);
```

#### 10. Suppliers Table
```sql
CREATE TABLE suppliers (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(200),
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    specialties JSON,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 11. Lens Orders Table
```sql
CREATE TABLE lens_orders (
    id VARCHAR(36) PRIMARY KEY,
    prescription_id VARCHAR(36) NOT NULL,
    supplier_id VARCHAR(36) NOT NULL,
    order_date DATETIME NOT NULL,
    expected_delivery DATE,
    received_date DATETIME,
    cost DECIMAL(10,2) NOT NULL,
    status ENUM('ordered', 'in_production', 'shipped', 'received', 'verified', 'mounted', 'ready') DEFAULT 'ordered',
    tracking_number VARCHAR(100),
    notes TEXT,
    technician_id VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
    FOREIGN KEY (technician_id) REFERENCES users(id),
    INDEX idx_status (status),
    INDEX idx_supplier (supplier_id),
    INDEX idx_order_date (order_date)
);
```

### Relationships Summary

1. **Users** → Multiple roles managing different aspects
2. **Patients** → Can have insurance info, consultations, payments
3. **Consultations** → Belong to patients, managed by doctors, can have prescriptions and exams
4. **Prescriptions** → Generated from consultations, lead to lens orders
5. **Lens Orders** → Connected to prescriptions, managed by suppliers and technicians
6. **Insurance Claims** → Link patients and consultations for coverage tracking
7. **Prospects** → Managed by commercials for business development

### Key Features

- **Role-based access control** through user roles
- **Complete patient journey** from prospecting to delivery
- **Financial tracking** with payments and insurance claims
- **Quality control** with technician verification steps
- **Audit trails** with created_at/updated_at timestamps
- **Flexible insurance handling** for both private and insured patients
- **Comprehensive prescription management** with detailed eye data
