export interface Note {
  id: string;
  title: string;
  content: any; // Tiptap JSON content
  parentId: string | null;
  updatedAt: string;
}

export interface User {
  email: string;
  name: string;
  picture: string;
}
