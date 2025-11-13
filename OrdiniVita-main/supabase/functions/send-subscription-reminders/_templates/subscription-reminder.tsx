import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Hr,
} from "npm:@react-email/components@0.0.22";
import * as React from "npm:react@18.3.1";

interface SubscriptionReminderEmailProps {
  therapistName: string;
  planName: string;
  amount: number;
  dueDate: Date;
  reminderType: "before" | "due" | "overdue";
  daysUntilDue: number;
}

export const SubscriptionReminderEmail = ({
  therapistName,
  planName,
  amount,
  dueDate,
  reminderType,
  daysUntilDue,
}: SubscriptionReminderEmailProps) => {
  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(dueDate));

  const formattedAmount = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(amount);

  const previewText =
    reminderType === "before"
      ? "Sua assinatura vence em 3 dias"
      : reminderType === "due"
      ? "Sua assinatura vence hoje"
      : "Sua assinatura está vencida";

  const emoji =
    reminderType === "before"
      ? "⏰"
      : reminderType === "due"
      ? "💳"
      : "⚠️";

  const title =
    reminderType === "before"
      ? "Lembrete: Assinatura vence em breve"
      : reminderType === "due"
      ? "Atenção: Pagamento vence hoje"
      : "Urgente: Assinatura vencida";

  const message =
    reminderType === "before"
      ? `Sua assinatura do plano ${planName} vence em 3 dias (${formattedDate}). Mantenha seu acesso ativo!`
      : reminderType === "due"
      ? `Sua assinatura do plano ${planName} vence hoje (${formattedDate}). Faça o pagamento para manter seu acesso sem interrupções.`
      : `Sua assinatura do plano ${planName} venceu há 3 dias. Seu acesso será suspenso em breve. Regularize o pagamento para continuar usando o Ordini.`;

  const ctaColor =
    reminderType === "before"
      ? "#14b8a6"
      : reminderType === "due"
      ? "#f59e0b"
      : "#ef4444";

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>
            {emoji} {title}
          </Heading>
          
          <Text style={text}>Olá {therapistName},</Text>
          
          <Text style={text}>{message}</Text>

          <Section style={infoBox}>
            <Text style={infoTitle}>Detalhes da Assinatura</Text>
            <Text style={infoText}>
              <strong>Plano:</strong> {planName}
            </Text>
            <Text style={infoText}>
              <strong>Valor:</strong> {formattedAmount}
            </Text>
            <Text style={infoText}>
              <strong>Vencimento:</strong> {formattedDate}
            </Text>
          </Section>

          <Section style={{ textAlign: "center", marginTop: "32px", marginBottom: "32px" }}>
            <Link
              href="https://app.ordini.com"
              style={{ ...button, backgroundColor: ctaColor }}
            >
              Acessar Painel de Pagamentos
            </Link>
          </Section>

          {reminderType === "overdue" && (
            <Section style={warningBox}>
              <Text style={warningText}>
                ⚠️ <strong>Atenção:</strong> Após 3 dias de atraso, seu acesso ao Ordini será suspenso automaticamente.
                Regularize seu pagamento o quanto antes para não perder acesso aos seus dados.
              </Text>
            </Section>
          )}

          <Hr style={divider} />

          <Text style={footer}>
            Dúvidas? Entre em contato conosco respondendo este email.
          </Text>

          <Text style={footer}>
            <strong>Ordini</strong> - Sistema de Gestão para Terapeutas
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default SubscriptionReminderEmail;

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "20px 0 48px",
  marginBottom: "64px",
  maxWidth: "600px",
};

const h1 = {
  color: "#1a1a1a",
  fontSize: "24px",
  fontWeight: "bold",
  margin: "40px 0",
  padding: "0",
  textAlign: "center" as const,
};

const text = {
  color: "#444",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "16px 20px",
};

const infoBox = {
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 20px",
};

const infoTitle = {
  color: "#1a1a1a",
  fontSize: "16px",
  fontWeight: "bold",
  margin: "0 0 12px 0",
};

const infoText = {
  color: "#444",
  fontSize: "14px",
  lineHeight: "24px",
  margin: "4px 0",
};

const warningBox = {
  backgroundColor: "#fef2f2",
  border: "1px solid #fecaca",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 20px",
};

const warningText = {
  color: "#991b1b",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0",
};

const button = {
  backgroundColor: "#14b8a6",
  borderRadius: "8px",
  color: "#fff",
  fontSize: "16px",
  fontWeight: "bold",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "12px 32px",
};

const divider = {
  borderColor: "#e2e8f0",
  margin: "32px 20px",
};

const footer = {
  color: "#64748b",
  fontSize: "12px",
  lineHeight: "20px",
  textAlign: "center" as const,
  margin: "8px 20px",
};
