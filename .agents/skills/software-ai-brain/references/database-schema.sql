-- Software AI Brain Standard Relational Schema
-- Database: software_ai_brain

CREATE DATABASE IF NOT EXISTS `software_ai_brain` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `software_ai_brain`;

-- 1. Master Pages
CREATE TABLE IF NOT EXISTS `pages` (
  `page_code` VARCHAR(50) PRIMARY KEY,
  `page_name` VARCHAR(100) NOT NULL,
  `page_type` ENUM('MASTER', 'TRANSACTION', 'REPORT', 'CONFIG') DEFAULT 'MASTER',
  `route_path` VARCHAR(150) NOT NULL,
  `ai_purpose` TEXT NULL,
  `user_purpose` TEXT NULL,
  `approval_status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'DRAFT',
  `approved_by` VARCHAR(100) NULL,
  `approved_at` DATETIME NULL,
  `updated_by` VARCHAR(100) NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Page Change Logs (Audit)
CREATE TABLE IF NOT EXISTS `page_logs` (
  `log_id` INT AUTO_INCREMENT PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `previous_value` TEXT NULL,
  `new_value` TEXT NULL,
  `action_by` VARCHAR(100) NOT NULL,
  `action_notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 3. Page Fields with Intrinsic Structural Behaviors & Mathematical Formulas
CREATE TABLE IF NOT EXISTS `page_fields` (
  `field_id` VARCHAR(50) PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `field_name` VARCHAR(100) NOT NULL,
  `data_type` VARCHAR(50) NOT NULL,
  `is_mandatory` TINYINT(1) DEFAULT 0,
  `format_pattern` VARCHAR(100) NULL,
  `character_rules` VARCHAR(255) NULL,
  `structural_behavior` TEXT NULL,
  `regex_pattern` VARCHAR(255) NULL,
  `example_value` VARCHAR(100) NULL,
  `is_computed` TINYINT(1) DEFAULT 0,
  `computation_formula` VARCHAR(255) NULL,
  `dependent_fields` VARCHAR(255) NULL,
  `validation_rule` VARCHAR(255) NULL,
  `source_of_truth` VARCHAR(100) DEFAULT 'DB Column',
  `business_purpose` TEXT NULL,
  `approval_status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'DRAFT',
  `approved_by` VARCHAR(100) NULL,
  `approved_at` DATETIME NULL,
  `updated_by` VARCHAR(100) NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 4. Page Field Logs (Audit)
CREATE TABLE IF NOT EXISTS `page_field_logs` (
  `log_id` INT AUTO_INCREMENT PRIMARY KEY,
  `field_id` VARCHAR(50) NOT NULL,
  `page_code` VARCHAR(50) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `previous_value` TEXT NULL,
  `new_value` TEXT NULL,
  `action_by` VARCHAR(100) NOT NULL,
  `action_notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`field_id`),
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 5. Page Business Rules
CREATE TABLE IF NOT EXISTS `page_rules` (
  `rule_id` VARCHAR(50) PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `rule_description` TEXT NOT NULL,
  `rule_type` VARCHAR(50) DEFAULT 'VALIDATION',
  `enforcement_level` ENUM('STRICT', 'WARNING', 'INFO') DEFAULT 'STRICT',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 6. Page Data Relationships
CREATE TABLE IF NOT EXISTS `page_relationships` (
  `rel_id` VARCHAR(50) PRIMARY KEY,
  `source_page_code` VARCHAR(50) NOT NULL,
  `target_page_code` VARCHAR(50) NOT NULL,
  `relationship_type` VARCHAR(50) NOT NULL,
  `description` TEXT NULL,
  INDEX (`source_page_code`)
) ENGINE=InnoDB;

-- 7. Role-Based Access Control (RBAC Permission Matrix)
CREATE TABLE IF NOT EXISTS `page_role_permissions` (
  `perm_id` VARCHAR(50) PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `role_name` VARCHAR(100) NOT NULL,
  `can_view` TINYINT(1) DEFAULT 1,
  `can_create` TINYINT(1) DEFAULT 0,
  `can_update` TINYINT(1) DEFAULT 0,
  `can_delete` TINYINT(1) DEFAULT 0,
  `can_approve` TINYINT(1) DEFAULT 0,
  `field_restrictions` TEXT NULL,
  `notes` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`page_code`),
  INDEX (`role_name`)
) ENGINE=InnoDB;

-- 8. Page User Flows
CREATE TABLE IF NOT EXISTS `page_flows` (
  `flow_id` VARCHAR(50) PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `flow_name` VARCHAR(100) NOT NULL,
  `step_order` INT NOT NULL DEFAULT 1,
  `ai_description` TEXT NULL,
  `user_description` TEXT NULL,
  `approval_status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'DRAFT',
  `approved_by` VARCHAR(100) NULL,
  `approved_at` DATETIME NULL,
  `updated_by` VARCHAR(100) NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 9. Flow Logs (Audit)
CREATE TABLE IF NOT EXISTS `flow_logs` (
  `log_id` INT AUTO_INCREMENT PRIMARY KEY,
  `flow_id` VARCHAR(50) NOT NULL,
  `page_code` VARCHAR(50) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `previous_value` TEXT NULL,
  `new_value` TEXT NULL,
  `action_by` VARCHAR(100) NOT NULL,
  `action_notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`flow_id`)
) ENGINE=InnoDB;

-- 10. Flow Test Cases
CREATE TABLE IF NOT EXISTS `flow_test_cases` (
  `test_id` VARCHAR(50) PRIMARY KEY,
  `flow_id` VARCHAR(50) NOT NULL,
  `page_code` VARCHAR(50) NOT NULL,
  `test_type` ENUM('POSITIVE', 'NEGATIVE', 'BOUNDARY', 'REGRESSION') DEFAULT 'POSITIVE',
  `test_scenario` TEXT NOT NULL,
  `expected_result` TEXT NOT NULL,
  `approval_status` ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'DRAFT',
  `approved_by` VARCHAR(100) NULL,
  `approved_at` DATETIME NULL,
  `updated_by` VARCHAR(100) NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`flow_id`),
  INDEX (`page_code`)
) ENGINE=InnoDB;

-- 11. Test Case Logs (Audit)
CREATE TABLE IF NOT EXISTS `test_case_logs` (
  `log_id` INT AUTO_INCREMENT PRIMARY KEY,
  `test_id` VARCHAR(50) NOT NULL,
  `flow_id` VARCHAR(50) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `previous_value` TEXT NULL,
  `new_value` TEXT NULL,
  `action_by` VARCHAR(100) NOT NULL,
  `action_notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`test_id`)
) ENGINE=InnoDB;

-- 12. Bugs Lifecycle (Linked to Flows and Test Cases)
CREATE TABLE IF NOT EXISTS `page_bugs` (
  `bug_id` VARCHAR(50) PRIMARY KEY,
  `page_code` VARCHAR(50) NOT NULL,
  `flow_id` VARCHAR(50) NULL,
  `test_id` VARCHAR(50) NULL,
  `bug_title` VARCHAR(255) NOT NULL,
  `bug_description` TEXT NOT NULL,
  `severity` ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW') DEFAULT 'MEDIUM',
  `status` ENUM('UNSOLVED', 'SOLVED') DEFAULT 'UNSOLVED',
  `problem_type` VARCHAR(100) NULL,
  `solution_type` VARCHAR(100) NULL,
  `solution_details` TEXT NULL,
  `resolved_by` VARCHAR(100) NULL,
  `resolved_at` DATETIME NULL,
  `created_by` VARCHAR(100) NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (`page_code`),
  INDEX (`status`)
) ENGINE=InnoDB;

-- 13. Bug Lifecycle Logs (Audit)
CREATE TABLE IF NOT EXISTS `bug_logs` (
  `log_id` INT AUTO_INCREMENT PRIMARY KEY,
  `bug_id` VARCHAR(50) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `previous_status` VARCHAR(50) NULL,
  `new_status` VARCHAR(50) NULL,
  `action_by` VARCHAR(100) NOT NULL,
  `action_notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`bug_id`)
) ENGINE=InnoDB;

-- 14. Reusable Solution Knowledge Engine
CREATE TABLE IF NOT EXISTS `solution_knowledge` (
  `solution_id` VARCHAR(50) PRIMARY KEY,
  `problem_type` VARCHAR(100) NOT NULL,
  `solution_type` VARCHAR(100) NOT NULL,
  `solution_title` VARCHAR(200) NOT NULL,
  `solution_template` TEXT NOT NULL,
  `code_reference` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (`problem_type`)
) ENGINE=InnoDB;
