import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DueDatePickerProps {
  date: Date | undefined;
  onChange: (date: Date | undefined) => void;
}

export function DueDatePicker({ date, onChange }: DueDatePickerProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">Expected payment date (optional)</Label>
      <Popover>
        <PopoverTrigger render={<Button
            type="button"
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground",
            )}
          />}>
          
            <CalendarIcon />
            {date ? format(date, "PPP") : <span>Pick a date</span>}
         
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={onChange}
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}