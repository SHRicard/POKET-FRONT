import { strings } from '@/shared/strings';
import { Screen } from '@/shared/ui';

import { TaskList } from '../components/task-list';

export function TasksScreen() {
  return (
    <Screen>
      <TaskList headerTitle={strings.tasks.title} />
    </Screen>
  );
}
