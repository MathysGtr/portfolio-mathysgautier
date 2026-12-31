import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shadcn calendar, styled with the site's existing theme tokens. */
function Calendar({ className, classNames, ...props }: React.ComponentProps<typeof DayPicker>) {
  const defaults = getDefaultClassNames();
  return (
    <DayPicker
      showOutsideDays
      className={cn("p-3 pointer-events-auto", className)}
      classNames={{
        root: cn(defaults.root, "relative"),
        months: "flex flex-col gap-4 sm:flex-row",
        month: "flex flex-col gap-4",
        month_caption: "flex h-8 items-center justify-center",
        caption_label: "text-sm font-medium",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: "inline-flex size-8 items-center justify-center rounded-md border border-input hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        button_next: "inline-flex size-8 items-center justify-center rounded-md border border-input hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-9 text-center text-xs font-normal text-muted-foreground",
        week: "mt-2 flex",
        day: "size-9 p-0 text-center text-sm",
        day_button: "size-9 rounded-md font-normal hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected: "rounded-md bg-primary text-primary-foreground",
        today: "rounded-md bg-accent text-accent-foreground",
        outside: "text-muted-foreground opacity-50",
        disabled: "text-muted-foreground opacity-50",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className }) => orientation === "left"
          ? <ChevronLeft className={cn("size-4", className)} />
          : <ChevronRight className={cn("size-4", className)} />,
      }}
      {...props}
    />
  );
}

export { Calendar };