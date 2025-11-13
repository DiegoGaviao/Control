# Exemplos de Uso da API Ordine

Este documento contém exemplos práticos de como usar a API do Ordine com curl, Postman ou JavaScript.

## 🔑 Autenticação

### Login (Obter Token JWT)

```bash
curl -X POST https://karinabotti.com.br/ordine/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@ordine.com",
    "senha": "admin123"
  }'
```

**Resposta de Sucesso:**
```json
{
  "success": true,
  "data": {
    "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "nome": "Admin Sistema",
      "email": "admin@ordine.com",
      "role_nome": "admin",
      "telefone": "(11) 98765-4321",
      "ativo": true
    }
  }
}
```

**JavaScript (Fetch):**
```javascript
const response = await fetch('https://karinabotti.com.br/ordine/api/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'admin@ordine.com',
    senha: 'admin123'
  })
});

const data = await response.json();
const token = data.data.token;

// Salvar token para usar nas próximas requisições
localStorage.setItem('token', token);
```

---

## 🏥 Health Check

Verificar se a API está funcionando:

```bash
curl https://karinabotti.com.br/ordine/api/health
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2025-01-15 10:30:00"
  }
}
```

---

## 👥 Pacientes

### Listar Todos os Pacientes

```bash
curl -X GET https://karinabotti.com.br/ordine/api/pacientes \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

**JavaScript:**
```javascript
const token = localStorage.getItem('token');

const response = await fetch('https://karinabotti.com.br/ordine/api/pacientes', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const data = await response.json();
console.log(data.data); // Array de pacientes
```

### Buscar Paciente por ID

```bash
curl -X GET https://karinabotti.com.br/ordine/api/pacientes/770e8400-e29b-41d4-a716-446655440001 \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

### Criar Novo Paciente

```bash
curl -X POST https://karinabotti.com.br/ordine/api/pacientes \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "João Silva",
    "cpf": "111.222.333-44",
    "telefone": "(11) 98888-7777",
    "email": "joao@email.com",
    "dataNascimento": "1980-05-20",
    "endereco": "Rua Exemplo, 456 - São Paulo, SP",
    "plano": "Particular",
    "observacoes": "Paciente com preferência por horários vespertinos"
  }'
```

**JavaScript:**
```javascript
const novoPaciente = {
  nome: "João Silva",
  cpf: "111.222.333-44",
  telefone: "(11) 98888-7777",
  email: "joao@email.com",
  dataNascimento: "1980-05-20",
  plano: "Particular"
};

const response = await fetch('https://karinabotti.com.br/ordine/api/pacientes', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(novoPaciente)
});

const data = await response.json();
console.log('Paciente criado:', data);
```

### Atualizar Paciente

```bash
curl -X PUT https://karinabotti.com.br/ordine/api/pacientes/ID_DO_PACIENTE \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "João Silva Santos",
    "telefone": "(11) 99999-8888",
    "email": "joao.novo@email.com",
    "plano": "Convênio"
  }'
```

### Desativar Paciente (Soft Delete)

```bash
curl -X DELETE https://karinabotti.com.br/ordine/api/pacientes/ID_DO_PACIENTE \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

---

## 📅 Agendamentos

### Listar Agendamentos (com Filtro de Data)

```bash
# Listar agendamentos entre datas
curl -X GET "https://karinabotti.com.br/ordine/api/agendamentos?dataInicio=2025-01-01&dataFim=2025-01-31" \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

**JavaScript:**
```javascript
const dataInicio = '2025-01-01';
const dataFim = '2025-01-31';

const response = await fetch(
  `https://karinabotti.com.br/ordine/api/agendamentos?dataInicio=${dataInicio}&dataFim=${dataFim}`,
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

const data = await response.json();
console.log('Agendamentos:', data.data);
```

### Criar Novo Agendamento

```bash
curl -X POST https://karinabotti.com.br/ordine/api/agendamentos \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "pacienteId": "770e8400-e29b-41d4-a716-446655440001",
    "terapeutaId": "660e8400-e29b-41d4-a716-446655440001",
    "dataHora": "2025-01-20T14:00:00",
    "duracao": 50,
    "valor": 200.00,
    "status": "agendado",
    "observacoes": "Primeira sessão"
  }'
```

**JavaScript:**
```javascript
const novoAgendamento = {
  pacienteId: "770e8400-e29b-41d4-a716-446655440001",
  terapeutaId: "660e8400-e29b-41d4-a716-446655440001",
  dataHora: "2025-01-20T14:00:00",
  duracao: 50,
  valor: 200.00,
  status: "agendado"
};

const response = await fetch('https://karinabotti.com.br/ordine/api/agendamentos', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(novoAgendamento)
});

const data = await response.json();
console.log('Agendamento criado:', data);
```

### Atualizar Status do Agendamento

```bash
curl -X PUT https://karinabotti.com.br/ordine/api/agendamentos/ID_DO_AGENDAMENTO \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "dataHora": "2025-01-20T14:00:00",
    "duracao": 50,
    "valor": 200.00,
    "status": "confirmado",
    "observacoes": "Paciente confirmou presença"
  }'
```

### Cancelar Agendamento

```bash
curl -X DELETE https://karinabotti.com.br/ordine/api/agendamentos/ID_DO_AGENDAMENTO \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

---

## 👨‍⚕️ Terapeutas

### Listar Todos os Terapeutas

```bash
curl -X GET https://karinabotti.com.br/ordine/api/terapeutas \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

### Criar Novo Terapeuta

```bash
curl -X POST https://karinabotti.com.br/ordine/api/terapeutas \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Dr. Roberto Costa",
    "email": "roberto@clinica.com",
    "telefone": "(11) 97777-6666",
    "especialidade": "Terapia Familiar",
    "cor": "#10b981"
  }'
```

---

## 💰 Financeiro

### Listar Lançamentos Financeiros

```bash
curl -X GET https://karinabotti.com.br/ordine/api/financeiro \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

### Obter Resumo Financeiro

```bash
curl -X GET https://karinabotti.com.br/ordine/api/financeiro/resumo \
  -H "Authorization: Bearer SEU_TOKEN_JWT"
```

### Criar Lançamento Manual

```bash
curl -X POST https://karinabotti.com.br/ordine/api/financeiro \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "terapeutaId": "660e8400-e29b-41d4-a716-446655440001",
    "tipo": "despesa",
    "descricao": "Compra de material de escritório",
    "valor": 150.00,
    "data": "2025-01-15",
    "statusPagamento": "pago",
    "formaPagamento": "cartao_credito"
  }'
```

### Marcar Lançamento como Pago

```bash
curl -X PUT https://karinabotti.com.br/ordine/api/financeiro/ID_DO_LANCAMENTO \
  -H "Authorization: Bearer SEU_TOKEN_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "statusPagamento": "pago",
    "formaPagamento": "pix"
  }'
```

---

## 🔒 Tratamento de Erros

A API retorna erros no seguinte formato:

**Exemplo de Erro 401 (Não Autenticado):**
```json
{
  "success": false,
  "error": "Token não fornecido"
}
```

**Exemplo de Erro 404 (Não Encontrado):**
```json
{
  "success": false,
  "error": "Paciente não encontrado"
}
```

**Exemplo de Erro 500 (Erro Interno):**
```json
{
  "success": false,
  "error": "Erro ao criar agendamento: mensagem de erro detalhada"
}
```

**JavaScript - Tratamento de Erros:**
```javascript
try {
  const response = await fetch('https://karinabotti.com.br/ordine/api/pacientes', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Erro na requisição');
  }

  console.log('Sucesso:', data.data);

} catch (error) {
  console.error('Erro:', error.message);
  // Mostrar mensagem para o usuário
}
```

---

## 📦 Exemplo Completo: Criar Agendamento com Validações

```javascript
async function criarAgendamento(dados) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Usuário não autenticado');
  }

  // Validações básicas
  if (!dados.pacienteId || !dados.terapeutaId || !dados.dataHora) {
    throw new Error('Dados obrigatórios não fornecidos');
  }

  try {
    const response = await fetch('https://karinabotti.com.br/ordine/api/agendamentos', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        pacienteId: dados.pacienteId,
        terapeutaId: dados.terapeutaId,
        dataHora: dados.dataHora,
        duracao: dados.duracao || 50,
        valor: dados.valor,
        status: 'agendado',
        observacoes: dados.observacoes || ''
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Erro ao criar agendamento');
    }

    console.log('Agendamento criado com sucesso!', result.data);
    return result.data;

  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    throw error;
  }
}

// Uso:
try {
  const novoAgendamento = await criarAgendamento({
    pacienteId: "770e8400-e29b-41d4-a716-446655440001",
    terapeutaId: "660e8400-e29b-41d4-a716-446655440001",
    dataHora: "2025-01-20T14:00:00",
    valor: 200.00,
    observacoes: "Primeira sessão"
  });

  alert('Agendamento criado!');
} catch (error) {
  alert('Erro: ' + error.message);
}
```

---

## 🧪 Testando com Postman

1. **Importar Collection:**
   - Crie uma nova collection no Postman chamada "Ordine API"

2. **Configurar Variáveis de Ambiente:**
   - `base_url`: `https://karinabotti.com.br/ordine/api`
   - `token`: (será preenchido após o login)

3. **Requisição de Login:**
   - Método: POST
   - URL: `{{base_url}}/login`
   - Body (JSON):
     ```json
     {
       "email": "admin@ordine.com",
       "senha": "admin123"
     }
     ```
   - Salvar o token retornado em `{{token}}`

4. **Requisições Autenticadas:**
   - Adicionar header em todas as requisições:
     - Key: `Authorization`
     - Value: `Bearer {{token}}`

---

**🎉 Pronto! Agora você pode integrar o frontend com a API do Ordine!**
