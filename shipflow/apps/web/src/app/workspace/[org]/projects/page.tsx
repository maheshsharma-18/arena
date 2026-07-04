import Link from 'next/link';
import {VStack} from '@astryxdesign/core/VStack';
import {HStack} from '@astryxdesign/core/HStack';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {getServerTrpc} from '@/lib/trpc-server';
import {NewProjectButton} from '@/components/workspace/new-project-button';

export default async function ProjectsPage({params}: {params: Promise<{org: string}>}) {
  const {org} = await params;
  const trpc = await getServerTrpc();
  const projects = await trpc.project.list();

  return (
    <VStack gap={6}>
      <HStack justify="between" align="center">
        <VStack gap={1}>
          <Heading level={1}>Projects</Heading>
          <Text type="body" color="secondary">Group feature requests, repositories, and Kanban boards by project.</Text>
        </VStack>
        <NewProjectButton />
      </HStack>

      {projects.length === 0 ? (
        <EmptyState title="No projects yet" description="Create your first project to start tracking feature requests." />
      ) : (
        <Grid columns={{minWidth: 260, max: 3}} gap={4}>
          {projects.map(project => (
            <Link key={project.id} href={`/workspace/${org}/projects/${project.id}`}>
              <Card variant="default" style={{padding: 20}}>
                <VStack gap={1}>
                  <Text type="label" weight="bold">{project.name}</Text>
                  <Text type="supporting" color="secondary">{project.description ?? 'No description yet.'}</Text>
                </VStack>
              </Card>
            </Link>
          ))}
        </Grid>
      )}
    </VStack>
  );
}
