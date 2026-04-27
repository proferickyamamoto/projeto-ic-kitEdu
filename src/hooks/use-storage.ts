import { useState, useEffect, useCallback } from 'react';
import { ClassRoom, Student } from '@/types';

const CLASSES_KEY = 'robot_app_classes';
const STUDENTS_KEY = 'robot_app_students';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save<T>(key: string, data: T) {
  localStorage.setItem(key, JSON.stringify(data));
}

export function useClasses() {
  const [classes, setClasses] = useState<ClassRoom[]>(() => load(CLASSES_KEY, []));

  useEffect(() => { save(CLASSES_KEY, classes); }, [classes]);

  const addClass = useCallback((c: ClassRoom) => setClasses(prev => [...prev, c]), []);
  const removeClass = useCallback((id: string) => setClasses(prev => prev.filter(c => c.id !== id)), []);
  const updateClass = useCallback((c: ClassRoom) => setClasses(prev => prev.map(x => x.id === c.id ? c : x)), []);

  return { classes, addClass, removeClass, updateClass };
}

export function useStudents() {
  const [students, setStudents] = useState<Student[]>(() => load(STUDENTS_KEY, []));

  useEffect(() => { save(STUDENTS_KEY, students); }, [students]);

  const addStudent = useCallback((s: Student) => setStudents(prev => [...prev, s]), []);
  const removeStudent = useCallback((id: string) => setStudents(prev => prev.filter(s => s.id !== id)), []);
  const getStudentsByClass = useCallback((classId: string) => students.filter(s => s.classId === classId), [students]);

  return { students, addStudent, removeStudent, getStudentsByClass };
}
