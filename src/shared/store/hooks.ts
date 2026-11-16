import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch, RootState } from './store';

// Usar estos hooks en toda la app en lugar de useDispatch/useSelector sin tipar
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
