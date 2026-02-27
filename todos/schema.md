# Todo System Schema

## Todo Item Structure

```json
{
  "id": "uuid",
  "title": "Task name",
  "contact": "Who to call/notify (optional)",
  "action": "What to do",
  "when": "ISO timestamp or recurring schedule",
  "context": "Additional notes/iteration details",
  "status": "pending|in_progress|completed",
  "created_at": "ISO timestamp",
  "updated_at": "ISO timestamp"
}
```

## Discord Commands

- `!todo add <title>` - Create new todo
- `!todo list` - Show all pending todos
- `!todo show <id>` - Show todo details
- `!todo update <id> <field> <value>` - Update a field
- `!todo done <id>` - Mark complete
- `!todo delete <id>` - Remove todo

## Reminders

Scheduled checks at:
- 8:00 AM
- 5:30 PM
- 9:00 PM

Posts outstanding todos to Discord if any exist.
