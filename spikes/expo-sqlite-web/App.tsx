import { useEffect, useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
});

const sqlite = openDatabaseSync('spike.db');
sqlite.execSync('CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL)');
const db = drizzle(sqlite);

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !__DEV__) {
  navigator.serviceWorker.register('/sw.js');
}

export default function App() {
  const [title, setTitle] = useState('');
  const [rows, setRows] = useState<{ id: number; title: string }[]>([]);

  const load = async () => setRows(await db.select().from(tasks));

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    await db.insert(tasks).values({ title });
    setTitle('');
    await load();
  };

  return (
    <View style={{ padding: 40, gap: 8 }}>
      <TextInput value={title} onChangeText={setTitle} placeholder="Task title" style={{ borderWidth: 1, padding: 8 }} />
      <Button title="Add task" onPress={add} />
      {rows.map((row) => (
        <Text key={row.id}>{row.title}</Text>
      ))}
    </View>
  );
}
