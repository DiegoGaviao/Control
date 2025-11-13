import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useFinancialChart } from '@/hooks/useFinancialChart';

export function FinancialChart() {
  const { monthlyRevenue, loading } = useFinancialChart();

  if (loading) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-80 w-full" />
        </CardContent>
      </Card>
    );
  }

  const totalRevenue = monthlyRevenue.reduce((sum, item) => sum + item.revenue, 0);
  const totalSessions = monthlyRevenue.reduce((sum, item) => sum + item.sessionsCount, 0);
  const averageRevenue = monthlyRevenue.length > 0 ? totalRevenue / monthlyRevenue.length : 0;

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-success" />
          Receita e Sessões (Últimos 12 Meses)
        </CardTitle>
        <CardDescription>
          Receita confirmada e sessões concluídas por mês
        </CardDescription>
      </CardHeader>
      <CardContent>
        {monthlyRevenue.length === 0 ? (
          <div className="h-80 flex items-center justify-center text-muted-foreground">
            Nenhum dado disponível
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-gradient-to-br from-success/10 to-success/5 rounded-lg p-4 border border-success/20">
                <p className="text-sm text-muted-foreground mb-1">Receita Total</p>
                <p className="text-2xl font-bold text-success">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(totalRevenue)}
                </p>
              </div>
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-4 border border-primary/20">
                <p className="text-sm text-muted-foreground mb-1">Média Mensal</p>
                <p className="text-2xl font-bold text-primary">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(averageRevenue)}
                </p>
              </div>
              <div className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 rounded-lg p-4 border border-chart-2/20">
                <p className="text-sm text-muted-foreground mb-1">Total Sessões</p>
                <p className="text-2xl font-bold text-chart-2">
                  {totalSessions}
                </p>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="month"
                  className="text-xs text-muted-foreground"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis
                  yAxisId="left"
                  className="text-xs text-muted-foreground"
                  tickFormatter={(value) =>
                    new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(value)
                  }
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  className="text-xs text-muted-foreground"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-background border border-border rounded-lg shadow-lg p-3">
                          <p className="font-semibold text-foreground mb-2">{payload[0].payload.month}</p>
                          <div className="space-y-1">
                            <p className="text-sm text-success">
                              Receita:{' '}
                              <span className="font-bold">
                                {new Intl.NumberFormat('pt-BR', {
                                  style: 'currency',
                                  currency: 'BRL',
                                }).format(Number(payload[0].value))}
                              </span>
                            </p>
                            <p className="text-sm text-chart-2">
                              Sessões: <span className="font-bold">{payload[0].payload.sessionsCount}</span>
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Pagamentos: <span className="font-medium">{payload[0].payload.paymentsCount}</span>
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  wrapperStyle={{
                    paddingTop: '20px',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="revenue"
                  name="Receita (R$)"
                  fill="hsl(var(--success))"
                  radius={[8, 8, 0, 0]}
                  className="cursor-pointer"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="sessionsCount"
                  name="Sessões Confirmadas"
                  stroke="hsl(var(--chart-2))"
                  strokeWidth={2}
                  dot={{ r: 4, fill: "hsl(var(--chart-2))" }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}
