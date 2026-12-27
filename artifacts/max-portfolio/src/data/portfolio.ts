export type PortfolioLanguage = "en" | "ru";

interface FocusArea {
  title: string;
  description: string;
  tags: string[];
}

export const focusAreas: Record<PortfolioLanguage, FocusArea[]> = {
  ru: [
    {
      title: "Backend и асинхронность",
      description: "Типизированные API на Python, асинхронные сервисы и исходящие HTTP-интеграции.",
      tags: ["Python 3.10+", "asyncio", "FastAPI", "Starlette", "aiohttp", "HTTPX", "Pydantic", "typing"],
    },
    {
      title: "Базы данных",
      description: "Реляционные, документные, кэш- и time-series хранилища, управляемая эволюция схем.",
      tags: ["PostgreSQL", "MongoDB", "Redis", "InfluxDB", "SQL", "SQLAlchemy 2.0", "Alembic"],
    },
    {
      title: "Сообщения и распределённые системы",
      description: "Очереди, стримы и обработка фоновых задач под нужную модель доставки.",
      tags: ["RabbitMQ (Quorum Queues)", "NATS (JetStream)", "Celery"],
    },
    {
      title: "Инфраструктура",
      description: "Linux-first доставка, оркестрация контейнеров и эксплуатация веб-серверов.",
      tags: ["Linux", "Docker", "Docker Swarm", "Nginx", "Apache", "Bash"],
    },
    {
      title: "Наблюдаемость",
      description: "Метрики, трейсы и логи для прозрачной работы распределённых систем.",
      tags: ["Prometheus", "Grafana", "OpenTelemetry", "LGTM Stack", "Loki"],
    },
    {
      title: "Тестирование",
      description: "Быстрая обратная связь, тестирование с реальной инфраструктурой и property-based тесты.",
      tags: ["Pytest", "pytest-asyncio", "Testcontainers", "Hypothesis"],
    },
    {
      title: "CI/CD",
      description: "Воспроизводимые проверки и пайплайны доставки Python-сервисов.",
      tags: ["GitHub Actions"],
    },
    {
      title: "AI и интеграции",
      description: "Асинхронный инструментарий для AI/LLM API, сетевое взаимодействие и Telegram-боты.",
      tags: ["AI / LLM", "API tooling", "Telegram bots"],
    },
  ],
  en: [
    {
      title: "Backend & Async",
      description: "Typed Python APIs, asynchronous services, and outbound HTTP integrations.",
      tags: ["Python 3.10+", "asyncio", "FastAPI", "Starlette", "aiohttp", "HTTPX", "Pydantic", "typing"],
    },
    {
      title: "Databases",
      description: "Relational, document, cache, and time-series storage with deliberate schema evolution.",
      tags: ["PostgreSQL", "MongoDB", "Redis", "InfluxDB", "SQL", "SQLAlchemy 2.0", "Alembic"],
    },
    {
      title: "Messaging & Distributed Systems",
      description: "Queues, streams, and task processing chosen for the delivery model each system needs.",
      tags: ["RabbitMQ (Quorum Queues)", "NATS (JetStream)", "Celery"],
    },
    {
      title: "Infrastructure",
      description: "Linux-first delivery, container orchestration, and web-server operations.",
      tags: ["Linux", "Docker", "Docker Swarm", "Nginx", "Apache", "Bash"],
    },
    {
      title: "Observability",
      description: "Metrics, traces, and logs that make distributed services easier to operate.",
      tags: ["Prometheus", "Grafana", "OpenTelemetry", "LGTM Stack", "Loki"],
    },
    {
      title: "Testing",
      description: "Fast feedback, realistic infrastructure in tests, and property-based edge-case discovery.",
      tags: ["Pytest", "pytest-asyncio", "Testcontainers", "Hypothesis"],
    },
    {
      title: "CI/CD",
      description: "Repeatable checks and delivery pipelines for Python services.",
      tags: ["GitHub Actions"],
    },
    {
      title: "AI & Integrations",
      description: "Async API tooling for AI/LLM services, networking, and Telegram automation.",
      tags: ["AI / LLM", "API tooling", "Telegram bots"],
    },
  ],
};
