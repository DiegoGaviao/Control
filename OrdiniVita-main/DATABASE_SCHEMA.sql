-- =====================================================
-- Ordine - Schema do Banco de Dados MySQL
-- Sistema de Agendamento para Clínicas
-- =====================================================

-- Criação do banco de dados
CREATE DATABASE IF NOT EXISTS ordine_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ordine_db;

-- =====================================================
-- Tabela: roles (Perfis de usuário)
-- =====================================================
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE,
    descricao TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: users (Usuários do sistema)
-- =====================================================
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    telefone VARCHAR(20),
    avatar VARCHAR(500),
    ativo BOOLEAN DEFAULT TRUE,
    ultimo_acesso TIMESTAMP NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_ativo (ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: user_roles (Relacionamento usuário-role)
-- =====================================================
CREATE TABLE user_roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    role_id INT NOT NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_role (user_id, role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: terapeutas
-- =====================================================
CREATE TABLE terapeutas (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    especialidade VARCHAR(255),
    cor VARCHAR(7) DEFAULT '#3b82f6',
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ativo (ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: pacientes
-- =====================================================
CREATE TABLE pacientes (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    nome VARCHAR(255) NOT NULL,
    cpf VARCHAR(14) UNIQUE,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    data_nascimento DATE,
    endereco TEXT,
    observacoes TEXT,
    plano VARCHAR(100),
    sessoes_pacote INT,
    sessoes_usadas INT DEFAULT 0,
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_nome (nome),
    INDEX idx_cpf (cpf),
    INDEX idx_telefone (telefone),
    INDEX idx_ativo (ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: agendamentos
-- =====================================================
CREATE TABLE agendamentos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    paciente_id CHAR(36) NOT NULL,
    terapeuta_id CHAR(36) NOT NULL,
    data_hora DATETIME NOT NULL,
    duracao INT NOT NULL DEFAULT 50 COMMENT 'Duração em minutos',
    valor DECIMAL(10, 2) NOT NULL,
    status ENUM('agendado', 'confirmado', 'concluido', 'cancelado', 'falta') DEFAULT 'agendado',
    observacoes TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
    FOREIGN KEY (terapeuta_id) REFERENCES terapeutas(id) ON DELETE RESTRICT,
    INDEX idx_data_hora (data_hora),
    INDEX idx_terapeuta (terapeuta_id),
    INDEX idx_paciente (paciente_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: lancamentos (Financeiro)
-- =====================================================
CREATE TABLE lancamentos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    agendamento_id CHAR(36),
    terapeuta_id CHAR(36) NOT NULL,
    paciente_id CHAR(36),
    tipo ENUM('receita', 'despesa') NOT NULL,
    descricao VARCHAR(500) NOT NULL,
    valor DECIMAL(10, 2) NOT NULL,
    data DATE NOT NULL,
    status_pagamento ENUM('pendente', 'pago', 'parcial', 'cancelado') DEFAULT 'pendente',
    forma_pagamento ENUM('dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'boleto'),
    observacoes TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE SET NULL,
    FOREIGN KEY (terapeuta_id) REFERENCES terapeutas(id) ON DELETE RESTRICT,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE SET NULL,
    INDEX idx_data (data),
    INDEX idx_terapeuta (terapeuta_id),
    INDEX idx_status (status_pagamento),
    INDEX idx_tipo (tipo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: clinica (Configurações da clínica)
-- =====================================================
CREATE TABLE clinica (
    id INT PRIMARY KEY DEFAULT 1,
    nome VARCHAR(255) NOT NULL,
    cnpj VARCHAR(18),
    endereco TEXT,
    telefone VARCHAR(20),
    email VARCHAR(255),
    logo VARCHAR(500),
    duracao_sessao_padrao INT DEFAULT 50,
    valor_sessao_padrao DECIMAL(10, 2) DEFAULT 200.00,
    horario_abertura TIME DEFAULT '08:00:00',
    horario_fechamento TIME DEFAULT '18:00:00',
    dias_funcionamento JSON COMMENT 'Array com dias da semana',
    intervalo_agendamento INT DEFAULT 10 COMMENT 'Minutos entre agendamentos',
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: configuracoes (Configurações gerais)
-- =====================================================
CREATE TABLE configuracoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chave VARCHAR(100) NOT NULL UNIQUE,
    valor TEXT,
    tipo ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    descricao TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Tabela: audit_logs (Logs de auditoria)
-- =====================================================
CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36),
    acao VARCHAR(100) NOT NULL,
    entidade VARCHAR(100),
    entidade_id VARCHAR(36),
    dados_anteriores JSON,
    dados_novos JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_entidade (entidade, entidade_id),
    INDEX idx_criado (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- SEEDS - Dados iniciais
-- =====================================================

-- Inserir roles
INSERT INTO roles (nome, descricao) VALUES
('admin', 'Administrador do sistema com acesso total'),
('terapeuta', 'Profissional que realiza atendimentos'),
('secretaria', 'Responsável por agendamentos e gestão administrativa');

-- Inserir usuário admin (senha: admin123)
INSERT INTO users (id, nome, email, senha, telefone, ativo) VALUES
('550e8400-e29b-41d4-a716-446655440000', 'Admin Sistema', 'admin@ordine.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '(11) 98765-4321', TRUE);

-- Associar admin ao role de admin
INSERT INTO user_roles (user_id, role_id) VALUES
('550e8400-e29b-41d4-a716-446655440000', 1);

-- Inserir usuário terapeuta demo (senha: demo123)
INSERT INTO users (id, nome, email, senha, telefone, ativo) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Dra. Maria Silva', 'maria@ordine.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '(11) 97654-3210', TRUE);

-- Associar ao role terapeuta
INSERT INTO user_roles (user_id, role_id) VALUES
('550e8400-e29b-41d4-a716-446655440001', 2);

-- Criar registro de terapeuta
INSERT INTO terapeutas (id, user_id, especialidade, cor, ativo) VALUES
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Psicologia Clínica', '#3b82f6', TRUE);

-- Inserir paciente demo
INSERT INTO pacientes (id, nome, cpf, telefone, email, data_nascimento, plano, ativo) VALUES
('770e8400-e29b-41d4-a716-446655440001', 'Pedro Santos', '123.456.789-00', '(11) 91234-5678', 'pedro@email.com', '1985-03-15', 'Particular', TRUE),
('770e8400-e29b-41d4-a716-446655440002', 'Julia Ferreira', '987.654.321-00', '(11) 92345-6789', 'julia@email.com', '1990-07-22', 'Convênio', TRUE);

-- Inserir agendamento demo
INSERT INTO agendamentos (id, paciente_id, terapeuta_id, data_hora, duracao, valor, status) VALUES
('880e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', DATE_ADD(NOW(), INTERVAL 1 DAY), 50, 200.00, 'agendado');

-- Inserir lançamento demo
INSERT INTO lancamentos (id, agendamento_id, terapeuta_id, paciente_id, tipo, descricao, valor, data, status_pagamento, forma_pagamento) VALUES
('990e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440001', 'receita', 'Sessão de terapia', 200.00, CURDATE(), 'pendente', 'pix');

-- Inserir configurações da clínica
INSERT INTO clinica (nome, cnpj, endereco, telefone, email, duracao_sessao_padrao, valor_sessao_padrao, dias_funcionamento) VALUES
('Clínica Bem-Estar', '12.345.678/0001-90', 'Rua das Flores, 123 - São Paulo, SP', '(11) 3456-7890', 'contato@clinicabemestar.com.br', 50, 200.00, '["segunda", "terça", "quarta", "quinta", "sexta"]');

-- =====================================================
-- Views úteis
-- =====================================================

-- View: Resumo de agendamentos por terapeuta
CREATE VIEW vw_agendamentos_resumo AS
SELECT 
    t.id as terapeuta_id,
    u.nome as terapeuta_nome,
    DATE(a.data_hora) as data,
    COUNT(*) as total_agendamentos,
    SUM(CASE WHEN a.status = 'concluido' THEN 1 ELSE 0 END) as concluidos,
    SUM(CASE WHEN a.status = 'cancelado' THEN 1 ELSE 0 END) as cancelados,
    SUM(a.valor) as valor_total
FROM agendamentos a
INNER JOIN terapeutas t ON a.terapeuta_id = t.id
INNER JOIN users u ON t.user_id = u.id
GROUP BY t.id, u.nome, DATE(a.data_hora);

-- View: Resumo financeiro mensal
CREATE VIEW vw_financeiro_mensal AS
SELECT 
    DATE_FORMAT(data, '%Y-%m') as mes,
    tipo,
    COUNT(*) as quantidade,
    SUM(valor) as total,
    status_pagamento
FROM lancamentos
GROUP BY DATE_FORMAT(data, '%Y-%m'), tipo, status_pagamento;

-- =====================================================
-- Stored Procedures
-- =====================================================

DELIMITER $$

-- Procedure: Marcar agendamento como concluído e atualizar pagamento
CREATE PROCEDURE sp_concluir_agendamento(IN p_agendamento_id CHAR(36))
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Erro ao concluir agendamento';
    END;
    
    START TRANSACTION;
    
    -- Atualizar status do agendamento
    UPDATE agendamentos 
    SET status = 'concluido', atualizado_em = NOW()
    WHERE id = p_agendamento_id;
    
    -- Marcar lançamento como pago (se houver)
    UPDATE lancamentos
    SET status_pagamento = 'pago', atualizado_em = NOW()
    WHERE agendamento_id = p_agendamento_id;
    
    COMMIT;
END$$

-- Procedure: Relatório de produtividade por terapeuta
CREATE PROCEDURE sp_relatorio_terapeuta(
    IN p_terapeuta_id CHAR(36),
    IN p_data_inicio DATE,
    IN p_data_fim DATE
)
BEGIN
    SELECT 
        DATE(a.data_hora) as data,
        COUNT(*) as total_sessoes,
        SUM(CASE WHEN a.status = 'concluido' THEN 1 ELSE 0 END) as sessoes_concluidas,
        SUM(CASE WHEN a.status = 'falta' THEN 1 ELSE 0 END) as faltas,
        SUM(CASE WHEN a.status = 'cancelado' THEN 1 ELSE 0 END) as cancelamentos,
        SUM(a.valor) as receita_total,
        SUM(CASE WHEN l.status_pagamento = 'pago' THEN l.valor ELSE 0 END) as receita_recebida
    FROM agendamentos a
    LEFT JOIN lancamentos l ON a.id = l.agendamento_id
    WHERE a.terapeuta_id = p_terapeuta_id
        AND DATE(a.data_hora) BETWEEN p_data_inicio AND p_data_fim
    GROUP BY DATE(a.data_hora)
    ORDER BY data DESC;
END$$

DELIMITER ;

-- =====================================================
-- Triggers
-- =====================================================

DELIMITER $$

-- Trigger: Atualizar sessões usadas do paciente ao concluir agendamento
CREATE TRIGGER trg_atualizar_sessoes_paciente
AFTER UPDATE ON agendamentos
FOR EACH ROW
BEGIN
    IF NEW.status = 'concluido' AND OLD.status != 'concluido' THEN
        UPDATE pacientes 
        SET sessoes_usadas = sessoes_usadas + 1
        WHERE id = NEW.paciente_id;
    END IF;
END$$

-- Trigger: Log de auditoria para alterações em agendamentos
CREATE TRIGGER trg_audit_agendamentos
AFTER UPDATE ON agendamentos
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (user_id, acao, entidade, entidade_id, dados_anteriores, dados_novos)
    VALUES (
        NULL,
        'UPDATE',
        'agendamentos',
        NEW.id,
        JSON_OBJECT(
            'status', OLD.status,
            'data_hora', OLD.data_hora,
            'valor', OLD.valor
        ),
        JSON_OBJECT(
            'status', NEW.status,
            'data_hora', NEW.data_hora,
            'valor', NEW.valor
        )
    );
END$$

DELIMITER ;

-- =====================================================
-- Índices adicionais para performance
-- =====================================================

CREATE INDEX idx_agendamentos_data_status ON agendamentos(data_hora, status);
CREATE INDEX idx_lancamentos_data_status ON lancamentos(data, status_pagamento);
CREATE INDEX idx_users_email_ativo ON users(email, ativo);

-- =====================================================
-- Grants de permissões (ajustar conforme necessário)
-- =====================================================

-- GRANT SELECT, INSERT, UPDATE, DELETE ON ordine_db.* TO 'ordine_user'@'localhost';
-- FLUSH PRIVILEGES;

-- =====================================================
-- FIM DO SCHEMA
-- =====================================================
