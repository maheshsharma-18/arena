import {notFound} from 'next/navigation';
import {getServerTrpc} from '@/lib/trpc-server';
import {KanbanBoard} from '@/components/workspace/kanban-board';

export default async function TaskBoardPage({params}: {params: Promise<{org: string; id: string}>}) {
  const {id} = await params;
  const trpc = await getServerTrpc();
  const project = await trpc.project.get({id}).catch(() => null);
  if (!project) notFound();

  const tasks = await trpc.task.listByProject({projectId: id});

  return <KanbanBoard projectId={id} initialTasks={tasks} projectName={project.name} />;
}
