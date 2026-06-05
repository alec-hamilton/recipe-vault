import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

type EditDetailsSheetProps = {
  title: string;
  sourceName: string | null;
  description: string | null;
  onSave: (values: {
    title: string;
    sourceName: string | null;
    description: string | null;
  }) => void;
  onCancel: () => void;
};

export function EditDetailsSheet({
  title: initialTitle,
  sourceName: initialSourceName,
  description: initialDescription,
  onSave,
  onCancel,
}: EditDetailsSheetProps) {
  const [title, setTitle] = useState(initialTitle);
  const [sourceName, setSourceName] = useState(initialSourceName ?? "");
  const [description, setDescription] = useState(initialDescription ?? "");

  const canSave = title.trim().length > 0;

  function handleDone() {
    if (!canSave) return;
    onSave({
      title: title.trim(),
      sourceName: sourceName.trim() || null,
      description: description.trim() || null,
    });
  }

  return (
    <View className="bg-stone-50 px-5 pt-4 pb-8">
      <View className="flex-row items-center justify-between">
        <Pressable onPress={onCancel}>
          <Text className="text-base text-violet-600">Cancel</Text>
        </Pressable>
        <Pressable onPress={handleDone} disabled={!canSave}>
          <Text
            className={`text-base font-semibold ${canSave ? "text-violet-600" : "text-zinc-300"}`}
          >
            Done
          </Text>
        </Pressable>
      </View>

      <Text className="mt-3 text-xl font-bold text-zinc-900">
        About this recipe
      </Text>

      <View className="mt-5 gap-3">
        <FieldGroup label="TITLE">
          <TextInput
            value={title}
            onChangeText={setTitle}
            className="text-base text-zinc-900"
            autoFocus
          />
        </FieldGroup>

        <FieldGroup label="AUTHOR" trailing="optional">
          <TextInput
            value={sourceName}
            onChangeText={setSourceName}
            className="text-base text-zinc-900"
          />
        </FieldGroup>

        <FieldGroup label="DESCRIPTION" trailing="optional">
          <TextInput
            value={description}
            onChangeText={setDescription}
            className="text-base text-zinc-900"
            multiline
            placeholder="A note for future-you — when to make it, who liked it..."
            placeholderTextColor="#a1a1aa"
          />
        </FieldGroup>
      </View>
    </View>
  );
}

function FieldGroup({
  label,
  trailing,
  children,
}: {
  label: string;
  trailing?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="rounded-xl bg-zinc-100 px-4 pb-3 pt-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {label}
        </Text>
        {trailing ? (
          <Text className="text-xs text-zinc-400">{trailing}</Text>
        ) : null}
      </View>
      <View className="mt-1">{children}</View>
    </View>
  );
}
