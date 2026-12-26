import os

from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import select

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
    "DATABASE_URL", "postgresql+psycopg://todo:todo@localhost:5432/todos"
)
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)


class Todo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    completed = db.Column(db.Boolean, nullable=False, default=False)

    def as_dict(self):
        return {"id": self.id, "title": self.title, "completed": self.completed}


@app.get("/api/health")
def health():
    db.session.execute(select(1))
    return jsonify({"status": "ok"})


@app.get("/api/todos")
def list_todos():
    todos = db.session.execute(
        select(Todo).order_by(Todo.id.desc())
    ).scalars().all()
    return jsonify([todo.as_dict() for todo in todos])


@app.post("/api/todos")
def create_todo():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be a JSON object."}), 400
    title = data.get("title", "").strip() if isinstance(data.get("title"), str) else ""
    if not title:
        return jsonify({"error": "A todo title is required."}), 400
    if len(title) > 200:
        return jsonify({"error": "Todo titles must be 200 characters or fewer."}), 400

    todo = Todo(title=title)
    db.session.add(todo)
    db.session.commit()
    return jsonify(todo.as_dict()), 201


@app.patch("/api/todos/<int:todo_id>")
def update_todo(todo_id):
    todo = db.session.get(Todo, todo_id)
    if todo is None:
        return jsonify({"error": "Todo not found."}), 404

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be a JSON object."}), 400
    if "completed" in data:
        if not isinstance(data["completed"], bool):
            return jsonify({"error": "Completed must be a boolean."}), 400
        todo.completed = data["completed"]
    if "title" in data:
        title = data["title"].strip() if isinstance(data["title"], str) else ""
        if not title:
            return jsonify({"error": "A todo title is required."}), 400
        if len(title) > 200:
            return jsonify({"error": "Todo titles must be 200 characters or fewer."}), 400
        todo.title = title

    db.session.commit()
    return jsonify(todo.as_dict())


@app.delete("/api/todos/<int:todo_id>")
def delete_todo(todo_id):
    todo = db.session.get(Todo, todo_id)
    if todo is None:
        return jsonify({"error": "Todo not found."}), 404
    db.session.delete(todo)
    db.session.commit()
    return "", 204


with app.app_context():
    db.create_all()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
