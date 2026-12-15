import type { EisenhowerTag } from '../../types/domain';

export interface QuadrantMeta {
  tag: EisenhowerTag;
  numeral: string;
  title: string;
  subtitle: string;
  borderClass: string;
  topRuleClass: string;
  headerBgClass: string;
  badgeClass: string;
  dotClass: string;
  chartColor: string;
}

export const EISENHOWER_QUADRANTS: readonly QuadrantMeta[] = [
  {
    tag: 'DO_FIRST',
    numeral: 'I',
    title: 'Do First',
    subtitle: 'Urgent & Important',
    borderClass: 'border-[#D9C7BE]',
    topRuleClass: 'bg-[#C84B31]',
    headerBgClass: 'bg-[#FBF3F0]',
    badgeClass: 'bg-[#FCEAE5] text-[#9E3520] border border-[#EBC7BE]',
    dotClass: 'bg-[#C84B31]',
    chartColor: '#C84B31',
  },
  {
    tag: 'SCHEDULE',
    numeral: 'II',
    title: 'Schedule',
    subtitle: 'Not Urgent & Important',
    borderClass: 'border-[#C5D2DE]',
    topRuleClass: 'bg-[#265C8F]',
    headerBgClass: 'bg-[#F2F6FA]',
    badgeClass: 'bg-[#E6EFF7] text-[#1D4973] border border-[#C5D7EA]',
    dotClass: 'bg-[#265C8F]',
    chartColor: '#265C8F',
  },
  {
    tag: 'DELEGATE',
    numeral: 'III',
    title: 'Delegate',
    subtitle: 'Urgent & Not Important',
    borderClass: 'border-[#DFD1B8]',
    topRuleClass: 'bg-[#B87314]',
    headerBgClass: 'bg-[#FBF7EE]',
    badgeClass: 'bg-[#F7EBD5] text-[#8A5409] border border-[#E8D0A6]',
    dotClass: 'bg-[#B87314]',
    chartColor: '#B87314',
  },
  {
    tag: 'ELIMINATE',
    numeral: 'IV',
    title: 'Eliminate',
    subtitle: 'Not Urgent & Not Important',
    borderClass: 'border-[#D9D3C7]',
    topRuleClass: 'bg-[#6B655B]',
    headerBgClass: 'bg-[#F5F1E9]',
    badgeClass: 'bg-[#ECE7DC] text-[#534E46] border border-[#D7D0C3]',
    dotClass: 'bg-[#6B655B]',
    chartColor: '#6B655B',
  },
] as const;

export const QUADRANT_BY_TAG: Record<EisenhowerTag, QuadrantMeta> = {
  DO_FIRST: EISENHOWER_QUADRANTS[0],
  SCHEDULE: EISENHOWER_QUADRANTS[1],
  DELEGATE: EISENHOWER_QUADRANTS[2],
  ELIMINATE: EISENHOWER_QUADRANTS[3],
};
