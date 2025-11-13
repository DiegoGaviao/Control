import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { dateKeyInAppTz } from "@/lib/timezone";

interface Session {
  id: string;
  scheduled_at: string;
  status: "scheduled" | "done" | "no_show" | "canceled";
  patients: { name: string };
  duration_minutes: number;
  amount: number;
}

interface CalendarViewProps {
  sessions: Session[];
}

export function CalendarView({ sessions }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedDaySessions, setSelectedDaySessions] = useState<Session[]>([]);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const monthNames = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];

  const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getSessionsForDay = (day: number) => {
    const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const targetDateKey = dateKeyInAppTz(targetDate);

    const daySessions = sessions.filter((session) => {
      const sessionDateKey = dateKeyInAppTz(session.scheduled_at);
      return sessionDateKey === targetDateKey;
    });

    return daySessions;
  };

  const getStatusBadgeVariant = (status: string): "default" | "secondary" | "destructive" => {
    switch (status) {
      case "done":
        return "default";
      case "canceled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "done":
        return "Concluída";
      case "scheduled":
        return "Agendada";
      case "canceled":
        return "Cancelada";
      case "no_show":
        return "Faltou";
      default:
        return status;
    }
  };

  const handleDayClick = (day: number) => {
    const daySessions = getSessionsForDay(day);

    if (daySessions.length > 0) {
      setSelectedDay(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
      setSelectedDaySessions(daySessions);
    }
  };

  const renderCalendarDays = () => {
    const days = [];

    // Empty cells before first day
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="h-24 border border-border bg-muted/20" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const daySessions = getSessionsForDay(day);

      days.push(
        <div
          key={day}
          onClick={() => handleDayClick(day)}
          className={`h-24 border border-border p-2 transition-all ${
            daySessions.length > 0 ? "cursor-pointer hover:bg-accent/10" : ""
          }`}
        >
          <div className="font-semibold text-sm mb-1">{day}</div>
          <div className="space-y-0.5">
            {daySessions.slice(0, 3).map((session) => {
              const sessionDate = new Date(session.scheduled_at);
              const time = sessionDate.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "America/Sao_Paulo",
              });

              return (
                <div
                  key={session.id}
                  className={`text-xs px-1.5 py-0.5 rounded ${
                    session.status === "done"
                      ? "bg-green-600 text-white border border-green-700"
                      : session.status === "scheduled"
                        ? "bg-amber-500 text-white border border-amber-600"
                        : "bg-gray-600 text-white border border-gray-700"
                  }`}
                >
                  <div className="font-semibold">{time}</div>
                  <div className="truncate">{session.patients.name}</div>
                </div>
              );
            })}
            {daySessions.length > 3 && (
              <div className="text-xs text-muted-foreground pl-1.5">+{daySessions.length - 3} mais</div>
            )}
          </div>
        </div>,
      );
    }

    return days;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Calendário Mensal
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={previousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-lg font-semibold min-w-[180px] text-center">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <Button variant="outline" size="icon" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex gap-4 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-600 border border-green-700" />
              <span>Concluída</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-amber-500 border border-amber-600" />
              <span>Agendada</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gray-600 border border-gray-700" />
              <span>Cancelada</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-0">
            {weekDays.map((day) => (
              <div key={day} className="font-semibold text-center p-2 border border-border bg-muted">
                {day}
              </div>
            ))}
            {renderCalendarDays()}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedDay} onOpenChange={() => setSelectedDay(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Sessões -{" "}
              {selectedDay?.toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {selectedDaySessions.map((session) => (
              <Card key={session.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{session.patients.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(session.scheduled_at).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "America/Sao_Paulo",
                        })}{" "}
                        • {session.duration_minutes} min • R$ {session.amount.toFixed(2)}
                      </p>
                    </div>
                    <Badge variant={getStatusBadgeVariant(session.status)}>{getStatusLabel(session.status)}</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
