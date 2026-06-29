import { TabsProvider } from '@/components/tabs/use-tabs'
import { Workspace } from '@/components/tabs/workspace'

export default function Page() {
  return (
    <TabsProvider>
      <Workspace />
    </TabsProvider>
  )
}
