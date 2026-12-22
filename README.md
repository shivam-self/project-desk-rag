# Project Desk

A browser-based retrieval-augmented question-answering demo. SQLite stores six fictional robotics lab records. The assistant ranks passages using parameterized SQL, passes them to FLAN-T5-small through Transformers.js, and displays the retrieved evidence alongside the generated answer. On first use the browser downloads the model. No API key is required.

[Live demo](https://shivam-self.github.io/project-desk-rag/) · [Reference project](https://github.com/sebastian-proell/local-tool-calling-agent)

This static adaptation uses a fixed retrieval workflow. The linked Python reference demonstrates autonomous LangGraph tool selection.
