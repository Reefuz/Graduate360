"use client";

import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/lib/store";
import { CURRENT_STUDENT_ID } from "@/data/passport";
import { skillRecords } from "@/lib/passport";

export function useStudent(studentId: string = CURRENT_STUDENT_ID) {
  const { students, projects } = useAppStore(useShallow((s) => ({ students: s.students, projects: s.projects })));
  return useMemo(() => {
    const student = students.find((s) => s.id === studentId)!;
    const mine = projects.filter((p) => p.studentId === studentId);
    const records = skillRecords(student, projects);
    return { student, projects: mine, records };
  }, [students, projects, studentId]);
}
