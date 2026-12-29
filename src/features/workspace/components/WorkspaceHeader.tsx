import { Text } from "@/shared/tw";

type Props = {
  title?: string;
};

export function WorkspaceHeader({
  title = "Visual Coding Environment",
}: Props) {
  return (
    <Text className="mb-3 text-2xl font-bold tracking-tight text-lab-ink">
      {title}
    </Text>
  );
}
