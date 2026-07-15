import { Card, Tabs, TabItem } from 'flowbite-react';
import { CirclePlus, QrCode } from 'flowbite-react-icons/outline';
import { HexBackground } from '../../components/HexBackground';
import { ThemeToggle } from '../../components/ThemeToggle';
import { CreateGroupForm } from '../CreateGroupForm';
import { JoinGroupForm } from '../JoinGroupForm';

export function LandingPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 dark:bg-gray-900">
      <HexBackground />
      <ThemeToggle className="fixed top-4 right-4 z-10" />
      <Card className="relative w-full max-w-md">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Payments Splitter</h1>
        <p className="-mt-2 text-gray-500 dark:text-gray-400">How would you like to p(l)ay?</p>

        <Tabs variant="underline">
          <TabItem title="Join a group" icon={QrCode} active>
            <JoinGroupForm />
          </TabItem>
          <TabItem title="Create a group" icon={CirclePlus}>
            <CreateGroupForm />
          </TabItem>
        </Tabs>
      </Card>
    </div>
  );
}
