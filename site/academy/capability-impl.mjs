import {searchCourses,assess,recordAnswer} from './engine.mjs';
export const catalogSearch = {run:({courses,query,category,offset,limit})=>searchCourses(courses,{query,category,offset,limit})};
export const evaluate = {run:({lesson,selection})=>assess(lesson,selection)};
export const review = {run:({state,course,lesson,selection,now})=>recordAnswer(state,course,lesson,selection,now)};
