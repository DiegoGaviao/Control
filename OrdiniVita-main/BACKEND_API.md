# Ordine - Backend API PHP

Este documento contém o código completo da API PHP para o sistema Ordine.

## Estrutura de Diretórios

```
backend/
├── public/
│   └── index.php          # Ponto de entrada
├── src/
│   ├── Config/
│   │   └── Database.php
│   ├── Controllers/
│   │   ├── AuthController.php
│   │   ├── AgendamentoController.php
│   │   ├── PacienteController.php
│   │   ├── TerapeutaController.php
│   │   └── FinanceiroController.php
│   ├── Middleware/
│   │   └── AuthMiddleware.php
│   └── Utils/
│       ├── JWT.php
│       └── Response.php
├── .env.example
└── composer.json
```

## Arquivo: backend/composer.json

```json
{
  "name": "ordine/api",
  "description": "API REST para sistema Ordine",
  "require": {
    "php": ">=8.1",
    "vlucas/phpdotenv": "^5.5",
    "firebase/php-jwt": "^6.8"
  },
  "autoload": {
    "psr-4": {
      "Ordine\\": "src/"
    }
  }
}
```

## Arquivo: backend/.env.example

```env
# Configurações do Banco de Dados
DB_HOST=localhost
DB_NAME=ordine_db
DB_USER=seu_usuario
DB_PASS=sua_senha
DB_CHARSET=utf8mb4

# JWT
JWT_SECRET=sua_chave_secreta_muito_segura_aqui_min_32_chars
JWT_EXPIRATION=86400

# SMTP (opcional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu@email.com
SMTP_PASS=sua_senha
SMTP_FROM=noreply@ordine.com

# Google Calendar (opcional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

# Ambiente
APP_ENV=production
APP_DEBUG=false
APP_URL=https://karinabotti.com.br/ordine
```

## Arquivo: backend/public/index.php

```php
<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;
use Ordine\Utils\Response;

// Carrega variáveis de ambiente
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Roteamento simples
$requestUri = $_SERVER['REQUEST_URI'];
$scriptName = dirname($_SERVER['SCRIPT_NAME']);
$path = str_replace($scriptName, '', $requestUri);
$path = parse_url($path, PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

try {
    // Remove barras extras e divide o caminho
    $path = trim($path, '/');
    $segments = explode('/', $path);
    
    // Verifica se é a rota de health check
    if ($path === 'api/health' || $path === 'health') {
        Response::success(['status' => 'ok', 'timestamp' => date('Y-m-d H:i:s')]);
        exit;
    }
    
    // Remove 'api' se presente
    if ($segments[0] === 'api') {
        array_shift($segments);
    }
    
    $resource = $segments[0] ?? '';
    $id = $segments[1] ?? null;
    
    // Roteamento para controllers
    switch ($resource) {
        case 'login':
        case 'auth':
            require_once __DIR__ . '/../src/Controllers/AuthController.php';
            $controller = new Ordine\Controllers\AuthController();
            if ($method === 'POST') {
                $controller->login();
            }
            break;
            
        case 'agendamentos':
            require_once __DIR__ . '/../src/Controllers/AgendamentoController.php';
            require_once __DIR__ . '/../src/Middleware/AuthMiddleware.php';
            
            Ordine\Middleware\AuthMiddleware::verify();
            $controller = new Ordine\Controllers\AgendamentoController();
            
            switch ($method) {
                case 'GET':
                    $id ? $controller->getById($id) : $controller->getAll();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
            }
            break;
            
        case 'pacientes':
            require_once __DIR__ . '/../src/Controllers/PacienteController.php';
            require_once __DIR__ . '/../src/Middleware/AuthMiddleware.php';
            
            Ordine\Middleware\AuthMiddleware::verify();
            $controller = new Ordine\Controllers\PacienteController();
            
            switch ($method) {
                case 'GET':
                    $id ? $controller->getById($id) : $controller->getAll();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
            }
            break;
            
        case 'terapeutas':
            require_once __DIR__ . '/../src/Controllers/TerapeutaController.php';
            require_once __DIR__ . '/../src/Middleware/AuthMiddleware.php';
            
            Ordine\Middleware\AuthMiddleware::verify();
            $controller = new Ordine\Controllers\TerapeutaController();
            
            switch ($method) {
                case 'GET':
                    $id ? $controller->getById($id) : $controller->getAll();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
            }
            break;
            
        case 'financeiro':
            require_once __DIR__ . '/../src/Controllers/FinanceiroController.php';
            require_once __DIR__ . '/../src/Middleware/AuthMiddleware.php';
            
            Ordine\Middleware\AuthMiddleware::verify();
            $controller = new Ordine\Controllers\FinanceiroController();
            
            switch ($method) {
                case 'GET':
                    if ($id === 'resumo') {
                        $controller->getResumo();
                    } else {
                        $id ? $controller->getById($id) : $controller->getAll();
                    }
                    break;
                case 'POST':
                    $controller->create();
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
            }
            break;
            
        default:
            Response::error('Recurso não encontrado', 404);
    }
    
} catch (Exception $e) {
    Response::error($e->getMessage(), 500);
}
```

## Arquivo: backend/src/Config/Database.php

```php
<?php
namespace Ordine\Config;

use PDO;
use PDOException;

class Database {
    private static $instance = null;
    private $conn;
    
    private function __construct() {
        try {
            $host = $_ENV['DB_HOST'];
            $db = $_ENV['DB_NAME'];
            $user = $_ENV['DB_USER'];
            $pass = $_ENV['DB_PASS'];
            $charset = $_ENV['DB_CHARSET'] ?? 'utf8mb4';
            
            $dsn = "mysql:host=$host;dbname=$db;charset=$charset";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            
            $this->conn = new PDO($dsn, $user, $pass, $options);
        } catch (PDOException $e) {
            throw new \Exception("Erro de conexão: " . $e->getMessage());
        }
    }
    
    public static function getInstance(): Database {
        if (self::$instance === null) {
            self::$instance = new Database();
        }
        return self::$instance;
    }
    
    public function getConnection(): PDO {
        return $this->conn;
    }
    
    private function __clone() {}
    public function __wakeup() {
        throw new \Exception("Cannot unserialize singleton");
    }
}
```

## Arquivo: backend/src/Utils/Response.php

```php
<?php
namespace Ordine\Utils;

class Response {
    public static function success($data, int $code = 200) {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => true,
            'data' => $data
        ]);
        exit;
    }
    
    public static function error(string $message, int $code = 400) {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'error' => $message
        ]);
        exit;
    }
    
    public static function getJsonInput() {
        $input = file_get_contents('php://input');
        return json_decode($input, true);
    }
}
```

## Arquivo: backend/src/Utils/JWT.php

```php
<?php
namespace Ordine\Utils;

use Firebase\JWT\JWT as FirebaseJWT;
use Firebase\JWT\Key;

class JWT {
    private static function getSecret(): string {
        return $_ENV['JWT_SECRET'];
    }
    
    private static function getExpiration(): int {
        return (int)($_ENV['JWT_EXPIRATION'] ?? 86400);
    }
    
    public static function encode(array $payload): string {
        $issuedAt = time();
        $expire = $issuedAt + self::getExpiration();
        
        $token = [
            'iat' => $issuedAt,
            'exp' => $expire,
            'data' => $payload
        ];
        
        return FirebaseJWT::encode($token, self::getSecret(), 'HS256');
    }
    
    public static function decode(string $token) {
        try {
            $decoded = FirebaseJWT::decode($token, new Key(self::getSecret(), 'HS256'));
            return $decoded->data;
        } catch (\Exception $e) {
            return false;
        }
    }
}
```

## Arquivo: backend/src/Middleware/AuthMiddleware.php

```php
<?php
namespace Ordine\Middleware;

use Ordine\Utils\JWT;
use Ordine\Utils\Response;

class AuthMiddleware {
    public static function verify() {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? '';
        
        if (!$authHeader || !preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
            Response::error('Token não fornecido', 401);
        }
        
        $token = $matches[1];
        $decoded = JWT::decode($token);
        
        if (!$decoded) {
            Response::error('Token inválido ou expirado', 401);
        }
        
        // Armazena dados do usuário em variável global
        $GLOBALS['user'] = $decoded;
        
        return $decoded;
    }
    
    public static function getCurrentUser() {
        return $GLOBALS['user'] ?? null;
    }
}
```

## Arquivo: backend/src/Controllers/AuthController.php

```php
<?php
namespace Ordine\Controllers;

use Ordine\Config\Database;
use Ordine\Utils\JWT;
use Ordine\Utils\Response;

class AuthController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    public function login() {
        $input = Response::getJsonInput();
        $email = $input['email'] ?? '';
        $senha = $input['senha'] ?? '';
        
        if (!$email || !$senha) {
            Response::error('Email e senha são obrigatórios');
        }
        
        try {
            $stmt = $this->db->prepare("
                SELECT u.*, r.nome as role_nome
                FROM users u
                LEFT JOIN user_roles ur ON u.id = ur.user_id
                LEFT JOIN roles r ON ur.role_id = r.id
                WHERE u.email = ? AND u.ativo = 1
                LIMIT 1
            ");
            
            $stmt->execute([$email]);
            $user = $stmt->fetch();
            
            if (!$user || !password_verify($senha, $user['senha'])) {
                Response::error('Credenciais inválidas', 401);
            }
            
            // Remove senha do retorno
            unset($user['senha']);
            
            // Gera token JWT
            $token = JWT::encode([
                'id' => $user['id'],
                'email' => $user['email'],
                'role' => $user['role_nome']
            ]);
            
            Response::success([
                'token' => $token,
                'user' => $user
            ]);
            
        } catch (\Exception $e) {
            Response::error('Erro ao fazer login: ' . $e->getMessage(), 500);
        }
    }
}
```

## Arquivo: backend/src/Controllers/PacienteController.php

```php
<?php
namespace Ordine\Controllers;

use Ordine\Config\Database;
use Ordine\Utils\Response;

class PacienteController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    public function getAll() {
        try {
            $stmt = $this->db->query("
                SELECT * FROM pacientes 
                WHERE ativo = 1
                ORDER BY nome ASC
            ");
            
            $pacientes = $stmt->fetchAll();
            Response::success($pacientes);
            
        } catch (\Exception $e) {
            Response::error('Erro ao buscar pacientes: ' . $e->getMessage(), 500);
        }
    }
    
    public function getById($id) {
        try {
            $stmt = $this->db->prepare("SELECT * FROM pacientes WHERE id = ?");
            $stmt->execute([$id]);
            $paciente = $stmt->fetch();
            
            if (!$paciente) {
                Response::error('Paciente não encontrado', 404);
            }
            
            Response::success($paciente);
            
        } catch (\Exception $e) {
            Response::error('Erro ao buscar paciente: ' . $e->getMessage(), 500);
        }
    }
    
    public function create() {
        $input = Response::getJsonInput();
        
        try {
            $stmt = $this->db->prepare("
                INSERT INTO pacientes (nome, cpf, telefone, email, data_nascimento, endereco, observacoes, plano, sessoes_pacote, sessoes_usadas, ativo)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            ");
            
            $stmt->execute([
                $input['nome'],
                $input['cpf'] ?? null,
                $input['telefone'],
                $input['email'] ?? null,
                $input['dataNascimento'] ?? null,
                $input['endereco'] ?? null,
                $input['observacoes'] ?? null,
                $input['plano'] ?? null,
                $input['sessoesPacote'] ?? null,
                $input['sessoesUsadas'] ?? 0
            ]);
            
            Response::success([
                'id' => $this->db->lastInsertId(),
                'message' => 'Paciente criado com sucesso'
            ], 201);
            
        } catch (\Exception $e) {
            Response::error('Erro ao criar paciente: ' . $e->getMessage(), 500);
        }
    }
    
    public function update($id) {
        $input = Response::getJsonInput();
        
        try {
            $stmt = $this->db->prepare("
                UPDATE pacientes SET
                    nome = ?,
                    cpf = ?,
                    telefone = ?,
                    email = ?,
                    data_nascimento = ?,
                    endereco = ?,
                    observacoes = ?,
                    plano = ?,
                    sessoes_pacote = ?,
                    sessoes_usadas = ?
                WHERE id = ?
            ");
            
            $stmt->execute([
                $input['nome'],
                $input['cpf'] ?? null,
                $input['telefone'],
                $input['email'] ?? null,
                $input['dataNascimento'] ?? null,
                $input['endereco'] ?? null,
                $input['observacoes'] ?? null,
                $input['plano'] ?? null,
                $input['sessoesPacote'] ?? null,
                $input['sessoesUsadas'] ?? 0,
                $id
            ]);
            
            Response::success(['message' => 'Paciente atualizado com sucesso']);
            
        } catch (\Exception $e) {
            Response::error('Erro ao atualizar paciente: ' . $e->getMessage(), 500);
        }
    }
    
    public function delete($id) {
        try {
            // Soft delete
            $stmt = $this->db->prepare("UPDATE pacientes SET ativo = 0 WHERE id = ?");
            $stmt->execute([$id]);
            
            Response::success(['message' => 'Paciente desativado com sucesso']);
            
        } catch (\Exception $e) {
            Response::error('Erro ao deletar paciente: ' . $e->getMessage(), 500);
        }
    }
}
```

## Arquivo: backend/src/Controllers/AgendamentoController.php

```php
<?php
namespace Ordine\Controllers;

use Ordine\Config\Database;
use Ordine\Utils\Response;

class AgendamentoController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getInstance()->getConnection();
    }
    
    public function getAll() {
        try {
            $dataInicio = $_GET['dataInicio'] ?? date('Y-m-d');
            $dataFim = $_GET['dataFim'] ?? date('Y-m-d', strtotime('+30 days'));
            
            $stmt = $this->db->prepare("
                SELECT 
                    a.*,
                    p.nome as paciente_nome,
                    t.nome as terapeuta_nome
                FROM agendamentos a
                INNER JOIN pacientes p ON a.paciente_id = p.id
                INNER JOIN terapeutas t ON a.terapeuta_id = t.id
                WHERE a.data_hora BETWEEN ? AND ?
                ORDER BY a.data_hora ASC
            ");
            
            $stmt->execute([$dataInicio, $dataFim]);
            $agendamentos = $stmt->fetchAll();
            
            Response::success($agendamentos);
            
        } catch (\Exception $e) {
            Response::error('Erro ao buscar agendamentos: ' . $e->getMessage(), 500);
        }
    }
    
    public function create() {
        $input = Response::getJsonInput();
        
        try {
            $this->db->beginTransaction();
            
            // Cria agendamento
            $stmt = $this->db->prepare("
                INSERT INTO agendamentos (paciente_id, terapeuta_id, data_hora, duracao, valor, status, observacoes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $input['pacienteId'],
                $input['terapeutaId'],
                $input['dataHora'],
                $input['duracao'] ?? 50,
                $input['valor'],
                $input['status'] ?? 'agendado',
                $input['observacoes'] ?? null
            ]);
            
            $agendamentoId = $this->db->lastInsertId();
            
            // Cria lançamento financeiro
            $stmt = $this->db->prepare("
                INSERT INTO lancamentos (agendamento_id, terapeuta_id, paciente_id, tipo, descricao, valor, data, status_pagamento)
                VALUES (?, ?, ?, 'receita', 'Sessão de terapia', ?, ?, 'pendente')
            ");
            
            $stmt->execute([
                $agendamentoId,
                $input['terapeutaId'],
                $input['pacienteId'],
                $input['valor'],
                date('Y-m-d', strtotime($input['dataHora']))
            ]);
            
            $this->db->commit();
            
            Response::success([
                'id' => $agendamentoId,
                'message' => 'Agendamento criado com sucesso'
            ], 201);
            
        } catch (\Exception $e) {
            $this->db->rollBack();
            Response::error('Erro ao criar agendamento: ' . $e->getMessage(), 500);
        }
    }
    
    public function update($id) {
        $input = Response::getJsonInput();
        
        try {
            $stmt = $this->db->prepare("
                UPDATE agendamentos SET
                    data_hora = ?,
                    duracao = ?,
                    valor = ?,
                    status = ?,
                    observacoes = ?,
                    atualizado_em = NOW()
                WHERE id = ?
            ");
            
            $stmt->execute([
                $input['dataHora'],
                $input['duracao'] ?? 50,
                $input['valor'],
                $input['status'],
                $input['observacoes'] ?? null,
                $id
            ]);
            
            Response::success(['message' => 'Agendamento atualizado com sucesso']);
            
        } catch (\Exception $e) {
            Response::error('Erro ao atualizar agendamento: ' . $e->getMessage(), 500);
        }
    }
    
    public function delete($id) {
        try {
            $stmt = $this->db->prepare("DELETE FROM agendamentos WHERE id = ?");
            $stmt->execute([$id]);
            
            Response::success(['message' => 'Agendamento cancelado com sucesso']);
            
        } catch (\Exception $e) {
            Response::error('Erro ao cancelar agendamento: ' . $e->getMessage(), 500);
        }
    }
}
```

_Continua nos próximos arquivos de documentação..._
