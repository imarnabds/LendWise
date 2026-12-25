/**
 * LendWise Shared Mobile Theme — Typography & Combined System
 */

import { baseColors, lenderColors, borrowerColors } from './colors';
import { AppRole } from '../types/auth';

export const typography = {
  fontFamilyRegular: 'Inter_400Regular',
  fontFamilyMedium: 'Inter_500Medium',
  fontFamilySemiBold: 'Inter_600SemiBold',
  fontFamilyBold: 'Inter_700Bold',
  
  sizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    xxl: 30,
  },
};

export const getThemeForRole = (role: AppRole) => {
  const roleColors = role === 'LENDER' ? lenderColors : borrowerColors;
  return {
    role,
    colors: {
      ...baseColors,
      ...roleColors,
    },
    typography,
    radius: {
      sm: 8,
      md: 12,
      lg: 16,
      full: 9999,
    },
  };
};

export type Theme = ReturnType<typeof getThemeForRole>;
