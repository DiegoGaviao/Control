# 🔐 Permissões de Administrador - Ordine

## Separação de Responsabilidades

### 👨‍💼 ADMIN (Superuser)
**Acesso**: Gestão financeira e cadastro de terapeutas

✅ **Pode fazer:**
- Criar e convidar terapeutas
- Gerenciar planos de assinatura
- Visualizar status financeiro dos terapeutas
- Ver quantidade de pacientes por terapeuta
- Configurar sistema global

❌ **NÃO pode fazer:**
- Ver detalhes dos pacientes
- Acessar prontuários
- Ver agendas dos terapeutas
- Modificar dados clínicos

### 👨‍⚕️ TERAPEUTA
**Acesso**: Gestão completa da própria clínica

✅ **Pode fazer:**
- Gerenciar seus próprios pacientes
- Acessar prontuários de seus pacientes
- Controlar agenda e sessões
- Registrar pagamentos
- Ver relatórios e métricas

❌ **NÃO pode fazer:**
- Ver dados de outros terapeutas
- Criar novos terapeutas
- Modificar planos do sistema

## RLS Policies Aplicadas

### Isolamento por Terapeuta
Todas as tabelas principais possuem `therapist_id` e RLS que garante:
- Pacientes: Apenas do próprio terapeuta
- Sessões: Apenas do próprio terapeuta
- Pagamentos: Apenas do próprio terapeuta
- Prontuários: Apenas do próprio terapeuta

### Admin Access
Admin tem policies separadas usando `is_superuser()`:
- Pode gerenciar tabela `therapists`
- Pode gerenciar `subscriptions`
- NÃO tem acesso a dados clínicos

## Implementação Atual

O sistema está configurado para:
1. Admin vê apenas dados agregados (contadores)
2. Admin não pode fazer queries diretas nas tabelas de pacientes
3. Cada terapeuta só vê seus próprios dados via RLS

✅ **Status**: Implementado e seguro
