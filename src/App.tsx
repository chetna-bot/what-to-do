/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, CheckCircle2, Circle, Star, AlertCircle, Sparkles, Calendar, ChevronLeft, ChevronRight, Flame } from 'lucide-react';

interface Task {
  id: string;
  text: string;
  completed: boolean;
  isMustWork: boolean;
  color: string;
  date: string; // YYYY-MM-DD
}

const COLORS = [
  'bg-[#FFD5C2]', // Peach
  'bg-[#FFB5C5]', // Pink
  'bg-[#FFFFFF]', // White
];

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (date: Date) => {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

export default function App() {
  const todayStr = getLocalDateString(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isMustWorkInput, setIsMustWorkInput] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  // Load from local storage with migration
  useEffect(() => {
    const saved = localStorage.getItem('what-to-do-tasks');
    if (saved) {
      try {
        const loadedTasks = JSON.parse(saved);
        // Ensure all loaded tasks have a date field (migrate old data)
        const migratedTasks = loadedTasks.map((t: any) => ({
          ...t,
          date: t.date || todayStr
        }));
        setTasks(migratedTasks);
      } catch (e) {
        console.error("Failed to parse tasks", e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('what-to-do-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;

    const newTask: Task = {
      id: crypto.randomUUID(),
      text: inputValue,
      completed: false,
      isMustWork: isMustWorkInput,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      date: selectedDate,
    };

    setTasks([newTask, ...tasks]);
    setInputValue('');
    setIsMustWorkInput(false);
  };

  const toggleComplete = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const toggleMustWork = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, isMustWork: !t.isMustWork } : t));
  };

  // Filter tasks based on selected date
  const tasksForSelectedDate = tasks.filter(t => t.date === selectedDate);
  const mustWorks = tasksForSelectedDate.filter(t => t.isMustWork);
  const regularTasks = tasksForSelectedDate.filter(t => !t.isMustWork);

  // Check if selected day is fully completed
  const isSelectedDayCompleted = tasksForSelectedDate.length > 0 && tasksForSelectedDate.every(t => t.completed);

  // Calculate current streak of consecutive completed days
  const currentStreak = React.useMemo(() => {
    // Group all tasks by date
    const dateTasks: { [date: string]: Task[] } = {};
    tasks.forEach(t => {
      if (!dateTasks[t.date]) {
        dateTasks[t.date] = [];
      }
      dateTasks[t.date].push(t);
    });

    // Determine which dates are fully completed
    const completedDates = new Set<string>();
    Object.keys(dateTasks).forEach(dateStr => {
      const dayTasks = dateTasks[dateStr];
      if (dayTasks.length > 0 && dayTasks.every(t => t.completed)) {
        completedDates.add(dateStr);
      }
    });

    if (completedDates.size === 0) return 0;

    // Count backwards from today
    let streak = 0;
    let currentDateToCheck = new Date();
    const todayFormatted = getLocalDateString(currentDateToCheck);

    if (completedDates.has(todayFormatted)) {
      streak = 1;
      while (true) {
        currentDateToCheck.setDate(currentDateToCheck.getDate() - 1);
        const prevDateStr = getLocalDateString(currentDateToCheck);
        if (completedDates.has(prevDateStr)) {
          streak++;
        } else {
          break;
        }
      }
    } else {
      // Check if yesterday was completed
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterdayFormatted = getLocalDateString(yesterdayDate);

      if (completedDates.has(yesterdayFormatted)) {
        streak = 1;
        let checkDate = new Date(yesterdayDate);
        while (true) {
          checkDate.setDate(checkDate.getDate() - 1);
          const prevDateStr = getLocalDateString(checkDate);
          if (completedDates.has(prevDateStr)) {
            streak++;
          } else {
            break;
          }
        }
      }
    }

    return streak;
  }, [tasks]);

  // Calendar calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevTotalDays = new Date(year, month, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const handleGoToToday = () => {
    setSelectedDate(todayStr);
    setCurrentMonth(new Date());
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Generate calendar cells
  const dayCells = [];
  
  // Previous month padding days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevTotalDays - i;
    const prevMonthDate = new Date(year, month - 1, dayNum);
    const dateStr = getLocalDateString(prevMonthDate);
    dayCells.push({ dayNum, isCurrentMonth: false, dateStr });
  }

  // Current month days
  for (let i = 1; i <= totalDays; i++) {
    const currentDate = new Date(year, month, i);
    const dateStr = getLocalDateString(currentDate);
    dayCells.push({ dayNum: i, isCurrentMonth: true, dateStr });
  }

  // Next month padding days to complete grid (multiples of 7)
  const remainingCells = 42 - dayCells.length;
  for (let i = 1; i <= remainingCells; i++) {
    const nextMonthDate = new Date(year, month + 1, i);
    const dateStr = getLocalDateString(nextMonthDate);
    dayCells.push({ dayNum: i, isCurrentMonth: false, dateStr });
  }

  // Group cells into weeks
  const weeks = [];
  for (let i = 0; i < dayCells.length; i += 7) {
    weeks.push(dayCells.slice(i, i + 7));
  }

  // Find if date has any tasks for indicator dots
  const getDayTaskIndicators = (dateStr: string) => {
    const dayTasks = tasks.filter(t => t.date === dateStr);
    return {
      hasMustWork: dayTasks.some(t => t.isMustWork && !t.completed),
      hasRegular: dayTasks.some(t => !t.isMustWork && !t.completed),
      allCompleted: dayTasks.length > 0 && dayTasks.every(t => t.completed)
    };
  };

  return (
    <div className="min-h-screen bg-[#FFD5C2] font-sans text-black p-4 md:p-8 selection:bg-black selection:text-white">
      <header className="max-w-5xl mx-auto mb-6 flex flex-col sm:flex-row justify-between items-end gap-4">
        <motion.div 
          initial={{ x: -30, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="relative animate-fade-in"
        >
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter leading-none">
            what <br /> to do?
          </h1>
          <motion.div 
            animate={{ rotate: [0, 8, -8, 0] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="absolute -top-3 -right-8 bg-[#FFB5C5] border-3 border-black p-1 rounded-lg shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            <Sparkles className="w-5 h-5" />
          </motion.div>
        </motion.div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Streak Badge */}
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-1 bg-[#FFB5C5] border-3 border-black px-2 py-1 shadow-[2.5px_2.5px_0px_0px_rgba(0,0,0,1)] text-[10px] font-black uppercase"
            >
              <Flame className="w-3 h-3 text-black fill-black animate-pulse" />
              <span>Streak: {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}</span>
            </motion.div>

            {/* Selected Date */}
            <div className="flex items-center gap-1.5 bg-white border-3 border-black px-2 py-1 shadow-[2.5px_2.5px_0px_0px_rgba(0,0,0,1)] text-[10px]">
              <Calendar className="w-3.5 h-3.5" />
              <span className="font-bold uppercase">
                Selected: {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>
          <p className="text-xs font-bold italic opacity-80">Plan your days with clarity.</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column: Calendar & Input */}
        <section className="md:col-span-5 flex flex-col gap-6">
          
          {/* Brutalist Interactive Calendar */}
          <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center justify-between mb-4 border-b-3 border-black pb-2">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-black" />
                <h3 className="text-sm font-black uppercase tracking-wider">{monthNames[month]} {year}</h3>
              </div>
              <div className="flex gap-1">
                <button 
                  onClick={handleGoToToday}
                  className="px-2 py-0.5 border-2 border-black text-[9px] font-bold uppercase bg-[#FFD5C2] hover:bg-[#FFB5C5] transition-colors"
                >
                  Today
                </button>
                <button 
                  onClick={handlePrevMonth}
                  className="p-1 border-2 border-black bg-white hover:bg-[#FFD5C2] transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={handleNextMonth}
                  className="p-1 border-2 border-black bg-white hover:bg-[#FFD5C2] transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                <div key={idx} className="text-[10px] font-black uppercase text-black/50 py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="space-y-1">
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="grid grid-cols-7 gap-1">
                  {week.map((cell, cellIdx) => {
                    const isSelected = cell.dateStr === selectedDate;
                    const isToday = cell.dateStr === todayStr;
                    const indicators = getDayTaskIndicators(cell.dateStr);

                    return (
                      <button
                        key={cellIdx}
                        onClick={() => setSelectedDate(cell.dateStr)}
                        className={`
                          relative aspect-square flex flex-col items-center justify-center border-2 border-black text-xs font-bold transition-all
                          ${cell.isCurrentMonth ? 'text-black' : 'text-black/30 bg-black/5'}
                          ${isToday && !isSelected ? 'bg-[#FFD5C2] border-dashed' : ''}
                          ${isSelected ? 'bg-black text-white border-black scale-[1.02]' : 'bg-white hover:bg-[#FFD5C2]/40'}
                        `}
                      >
                        <span className={isToday ? "underline decoration-2" : ""}>{cell.dayNum}</span>
                        
                        {/* Dot Indicators */}
                        <div className="absolute bottom-1 flex gap-0.5 justify-center w-full">
                          {indicators.hasMustWork && (
                            <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-[#FFB5C5]' : 'bg-[#FFB5C5]'}`} />
                          )}
                          {indicators.hasRegular && (
                            <span className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-black/40'}`} />
                          )}
                          {indicators.allCompleted && (
                            <span className="w-1 h-1 rounded-full bg-emerald-500" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Input Section */}
          <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <h3 className="text-xs font-black uppercase mb-3 flex items-center gap-1.5 border-b-2 border-black pb-1.5">
              <Plus className="w-4 h-4" /> Add Task for {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </h3>
            <form onSubmit={addTask} className="flex flex-col gap-3">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type something to do..."
                className="w-full bg-white border-3 border-black p-3 text-xs font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:outline-none focus:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all placeholder:text-black/30"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsMustWorkInput(!isMustWorkInput)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 border-3 border-black font-bold uppercase text-[10px] transition-all shadow-[2.5px_2.5px_0px_0px_rgba(0,0,0,1)] hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-0.5 active:translate-y-0.5 ${isMustWorkInput ? 'bg-[#FFB5C5]' : 'bg-white'}`}
                >
                  <Star className={`w-3.5 h-3.5 ${isMustWorkInput ? 'fill-black' : ''}`} />
                  Must Do?
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-black text-white py-2.5 border-3 border-black font-bold uppercase text-[10px] flex items-center justify-center gap-1.5 shadow-[2.5px_2.5px_0px_0px_rgba(255,255,255,0.3)] hover:bg-white hover:text-black transition-all active:translate-x-0.5 active:translate-y-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Right Columns: Tasks Lists */}
        <section className="md:col-span-7 flex flex-col gap-6">
          
          {isSelectedDayCompleted && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white border-3 border-black p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-black" />
              <span>Day fully completed! Streak is safe! 🔥</span>
              <Sparkles className="w-3.5 h-3.5 text-black" />
            </motion.div>
          )}
          
          {/* Must Works Column */}
          <div className="bg-[#FFB5C5] border-3 border-black p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-h-[220px]">
            <div className="flex items-center gap-2 mb-4 border-b-3 border-black pb-2">
              <AlertCircle className="w-4 h-4" />
              <h2 className="text-base font-bold uppercase italic tracking-tight">Must Works</h2>
              <span className="ml-auto text-[10px] bg-black text-white font-bold px-1.5 py-0.5">
                {mustWorks.filter(t => !t.completed).length} Urgent
              </span>
            </div>
            
            <div className="space-y-2.5">
              <AnimatePresence mode="popLayout">
                {mustWorks.length === 0 ? (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-[11px] font-bold text-black/50 italic"
                  >
                    No must-do tasks for this day.
                  </motion.p>
                ) : (
                  mustWorks.map((task) => (
                    <TaskItem 
                      key={task.id} 
                      task={task} 
                      onToggle={() => toggleComplete(task.id)} 
                      onDelete={() => deleteTask(task.id)}
                      onToggleMust={() => toggleMustWork(task.id)}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Regular Tasks Column */}
          <div className="bg-white border-3 border-black p-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] min-h-[260px]">
            <div className="flex items-center gap-2 mb-4 border-b-3 border-black pb-2">
              <CheckCircle2 className="w-4 h-4" />
              <h2 className="text-base font-bold uppercase italic tracking-tight">Daily List</h2>
              <span className="ml-auto text-[10px] bg-black/10 font-bold px-1.5 py-0.5">
                {regularTasks.filter(t => !t.completed).length} Left
              </span>
            </div>

            <div className="space-y-2.5">
              <AnimatePresence mode="popLayout">
                {regularTasks.length === 0 ? (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-[11px] font-bold text-black/50 italic"
                  >
                    Daily list is clear for this day!
                  </motion.p>
                ) : (
                  regularTasks.map((task) => (
                    <TaskItem 
                      key={task.id} 
                      task={task} 
                      onToggle={() => toggleComplete(task.id)} 
                      onDelete={() => deleteTask(task.id)}
                      onToggleMust={() => toggleMustWork(task.id)}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl mx-auto mt-10 pt-6 border-t-3 border-black flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex gap-4">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold uppercase text-black/60">Completed</span>
            <span className="text-lg font-black">{tasks.filter(t => t.completed).length}</span>
          </div>
          <div className="w-px bg-black h-8"></div>
          <div className="flex flex-col">
            <span className="text-[9px] font-bold uppercase text-black/60">Pending</span>
            <span className="text-lg font-black">{tasks.filter(t => !t.completed).length}</span>
          </div>
        </div>
        <p className="font-bold uppercase text-[10px] tracking-wider opacity-80">Peach. Pink. White. Stay Focused.</p>
      </footer>
    </div>
  );
}

function TaskItem({ task, onToggle, onDelete, onToggleMust }: { 
  task: Task, 
  onToggle: () => void, 
  onDelete: () => void,
  onToggleMust: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ scale: 0.95, opacity: 0, y: 8 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.95, opacity: 0, x: -20 }}
      whileHover={{ x: 1.5 }}
      className={`group flex items-center gap-2.5 p-2.5 border-3 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] transition-all ${task.color} ${task.completed ? 'opacity-60 grayscale-[0.3]' : ''}`}
    >
      <button 
        onClick={onToggle}
        className="flex-shrink-0 transition-transform hover:scale-110 active:scale-90"
      >
        {task.completed ? (
          <CheckCircle2 className="w-5 h-5 fill-black text-white" />
        ) : (
          <Circle className="w-5 h-5" />
        )}
      </button>

      <span className={`flex-1 text-xs font-bold leading-snug ${task.completed ? 'line-through decoration-2 opacity-60' : ''}`}>
        {task.text}
      </span>

      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={onToggleMust}
          className={`p-1 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:bg-white transition-colors ${task.isMustWork ? 'bg-[#FFB5C5]' : 'bg-white/50'}`}
          title={task.isMustWork ? "Move to Daily List" : "Move to Must Works"}
        >
          <Star className={`w-3 h-3 ${task.isMustWork ? 'fill-black' : ''}`} />
        </button>
        <button 
          onClick={onDelete}
          className="p-1 bg-white/50 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:bg-rose-400 hover:text-white transition-colors"
          title="Delete Task"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  );
}


