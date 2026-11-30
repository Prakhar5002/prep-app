window.PREP_SITE.registerTopic({
  id: "fde-fastapi",
  module: "fde-code",
  title: "Python APIs: FastAPI & Pydantic",
  estimatedReadTime: "60 min",
  tags: ["fde","python","fastapi","pydantic","dependency-injection","jwt","oauth2","sqlalchemy","asyncpg","postgresql","anthropic","tool-calling","streaming","pytest","uvicorn","docker"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">FastAPI is a Python web framework where <strong>type hints drive everything</strong>. You declare path, query and body parameters with types and Pydantic models, and FastAPI validates the request, converts types, returns clear 422 errors and generates OpenAPI docs. Dependencies such as the DB session or the current user are injected with <code>Depends</code>.</p>
  <p class="interview-say-why"><span>Why it matters</span> It is the most common way to put a Python API, an internal tool or an LLM feature in front of users. For an FDE it is the fastest path from a Python script to a typed, documented, testable service at the customer.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can show how I'd structure an endpoint that calls Claude with read-only tools and streams the answer, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Pydantic models at the edges, <code>Depends</code> for everything shared, async all the way down.</strong> Validate every input and output with Pydantic, inject the DB session and current user, keep I/O async (httpx, asyncpg, the async Anthropic client), and test with <code>TestClient</code> plus <code>dependency_overrides</code>.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Routes:</strong> <code>@app.get("/items/{item_id}")</code>. Path params come from the URL template, simple typed args not in the path are <strong>query</strong> params, Pydantic model args are the <strong>JSON body</strong>.</li>
    <li><strong>Pydantic v2:</strong> <code>BaseModel</code>, <code>Field(min_length=..., ge=...)</code>, <code>@field_validator</code>, <code>model_dump()</code>, <code>model_validate()</code>. Bad input returns <strong>422</strong> automatically.</li>
    <li><strong>response_model</strong> filters the output: a <code>UserOut</code> without <code>password_hash</code> means it can never leak.</li>
    <li><strong>Depends</strong> = NestJS providers + guards in one idea: a function whose result is injected. Dependencies can depend on other dependencies, can <code>yield</code> for cleanup, and can be swapped in tests.</li>
    <li><strong>async def vs def:</strong> <code>async def</code> runs on the event loop, so only await non-blocking libraries inside it. Plain <code>def</code> endpoints run in a thread pool, which is safe for blocking code.</li>
    <li><strong>Auth:</strong> <code>OAuth2PasswordBearer</code> reads the Bearer token; a <code>get_current_user</code> dependency decodes the JWT (PyJWT), checks expiry, audience and issuer, and raises 401. Role checks are another dependency (403).</li>
    <li><strong>Errors:</strong> raise <code>HTTPException(status_code, detail)</code>; map domain errors with <code>@app.exception_handler</code>; never return stack traces.</li>
    <li><strong>BackgroundTasks</strong> run after the response is sent, in the same process. Use a real queue for work that must not be lost.</li>
    <li><strong>LLM calls:</strong> one <code>AsyncAnthropic</code> client created at startup; stream with <code>client.messages.stream(...)</code> and a <code>StreamingResponse</code>; tool calling is a loop until <code>stop_reason</code> is no longer <code>"tool_use"</code>. Tools are read-only and scoped to the authenticated user.</li>
    <li><strong>Database:</strong> SQLAlchemy 2.0 async with the <code>asyncpg</code> driver; one <code>AsyncSession</code> per request via a <code>yield</code> dependency; Alembic for migrations.</li>
    <li><strong>Lifespan:</strong> create and close shared clients (DB engine, httpx, Anthropic) in the <code>lifespan</code> context manager.</li>
    <li><strong>Testing:</strong> <code>TestClient(app)</code> with pytest; override <code>get_db</code>, <code>get_current_user</code> and the LLM client through <code>app.dependency_overrides</code>.</li>
    <li><strong>Run:</strong> <code>fastapi dev main.py</code> locally, <code>uvicorn app.main:app --host 0.0.0.0 --port 8000</code> in production, inside a slim Docker image running as a non-root user.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Calling blocking code inside <code>async def</code>.</strong> Using <code>requests</code>, the sync Anthropic client, a sync DB driver or <code>time.sleep</code> inside an async endpoint freezes the whole server, because every request shares one event loop. Fix: use async libraries (httpx.AsyncClient, AsyncAnthropic, asyncpg) with <code>await</code>, or declare the endpoint with plain <code>def</code> so FastAPI runs it in a thread pool.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I've built backends with NestJS and PostgreSQL, so FastAPI maps well for me: Pydantic models play the role of DTOs with class-validator, and <code>Depends</code> covers what providers and guards do in NestJS."</div>
  <div class="revision-say">"For the homeowner assistant I prototyped with Fastify and Claude tool calling, the tools were read-only and scoped to the logged-in homeowner, with a rule-based offline fallback. In FastAPI I'd keep the same design: the user comes from a dependency, and the tools never take a user id from the model."</div>
  <div class="revision-say">"Every external call is async with a timeout, and in tests I swap the database and the LLM client through dependency overrides, so the suite is fast and deterministic."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What FastAPI is</h3>
<ul>
  <li>A Python framework for HTTP APIs, built on <strong>Starlette</strong> (the async web layer) and <strong>Pydantic</strong> (validation and serialisation).</li>
  <li>It reads your function signatures and type hints to decide where each parameter comes from, how to validate it and how to document it.</li>
  <li>It generates an OpenAPI schema automatically, with interactive docs at <code>/docs</code> (Swagger UI) and <code>/redoc</code>. That is very useful when handing an API to a customer team.</li>
  <li>It runs on an ASGI server, usually <strong>uvicorn</strong>. ASGI is to Python what the Node HTTP server is to Express: the layer that speaks HTTP and calls your app.</li>
</ul>

<h3>Why FDEs use it</h3>
<ul>
  <li><strong>Speed to a working service.</strong> A Python script that cleans data or calls an LLM becomes an API in a few dozen lines.</li>
  <li><strong>Validation for free.</strong> Customer systems send messy data. Pydantic rejects it early with field-level errors instead of crashing deep in your code.</li>
  <li><strong>The AI ecosystem is Python.</strong> The Anthropic SDK, retrieval libraries and eval tools all live here, so an LLM-backed endpoint is natural. See <a href="#/topic/ai-llm-integration">LLM integration</a> and <a href="#/topic/ai-agents-tools">Agents &amp; tools</a>.</li>
  <li><strong>Self-documenting contracts.</strong> The OpenAPI schema can generate a TypeScript client for the customer's frontend.</li>
</ul>

<h3>FastAPI vs Express vs NestJS</h3>
<table>
  <thead><tr><th>Concern</th><th>Express</th><th>NestJS</th><th>FastAPI</th></tr></thead>
  <tbody>
    <tr><td>Language</td><td>JS/TS</td><td>TS</td><td>Python</td></tr>
    <tr><td>Style</td><td>Minimal, middleware chain</td><td>Opinionated: modules, controllers, providers, decorators</td><td>Minimal but typed: functions + type hints + <code>Depends</code></td></tr>
    <tr><td>Routing</td><td><code>app.get("/x", handler)</code></td><td><code>@Controller</code> + <code>@Get()</code></td><td><code>@app.get("/x")</code> / <code>APIRouter</code></td></tr>
    <tr><td>Validation</td><td>Manual or zod/joi middleware</td><td>DTO classes + <code>class-validator</code> + <code>ValidationPipe</code></td><td>Pydantic models, automatic, 422 on failure</td></tr>
    <tr><td>Dependency injection</td><td>None built in</td><td>IoC container, <code>@Injectable</code>, module scopes</td><td><code>Depends()</code> on any callable, per request, no container</td></tr>
    <tr><td>Auth</td><td>Passport middleware</td><td>Guards + Passport strategies</td><td>Security dependencies (<code>OAuth2PasswordBearer</code>, custom <code>Depends</code>)</td></tr>
    <tr><td>Errors</td><td>Error middleware</td><td>Exception filters, <code>HttpException</code></td><td><code>HTTPException</code> + <code>exception_handler</code></td></tr>
    <tr><td>Docs</td><td>Manual (swagger-jsdoc)</td><td><code>@nestjs/swagger</code> decorators</td><td>Automatic from types</td></tr>
    <tr><td>ORM</td><td>Prisma, TypeORM, Knex</td><td>TypeORM, Prisma, MikroORM</td><td>SQLAlchemy 2.0, SQLModel</td></tr>
    <tr><td>Testing</td><td>supertest + jest</td><td><code>Test.createTestingModule</code> + supertest</td><td><code>TestClient</code> + pytest, <code>dependency_overrides</code></td></tr>
    <tr><td>Background work</td><td>BullMQ</td><td><code>@nestjs/bull</code>, schedulers</td><td><code>BackgroundTasks</code> (light), Celery/ARQ/RQ (durable)</td></tr>
    <tr><td>Server</td><td>Node http</td><td>Express or Fastify adapter</td><td>uvicorn (ASGI)</td></tr>
  </tbody>
</table>
<p>If you know <a href="#/topic/be-nestjs">NestJS</a>, the main shift is that FastAPI has no modules or IoC container. Injection is just "call this function and give me its result", declared right in the endpoint signature. Compare with <a href="#/topic/be-express">Express</a> for the minimal style.</p>

<h3>When FastAPI is not the right tool</h3>
<ul>
  <li>The customer's team is all Node or Java and will own the code: build it in their stack (see <a href="#/topic/fde-java">Java</a>).</li>
  <li>You need a full admin site, ORM and auth out of the box: Django may fit better.</li>
  <li>It is a one-off data job: a CLI script or a scheduled job is simpler than an API. See <a href="#/topic/fde-python">Python for FDEs</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The life of a request</h3>
<div class="diagram">
<pre>
 HTTP request
     │
     ▼
 uvicorn (ASGI server) ──► middleware (CORS, request id, timing)
     │
     ▼
 router matches path + method
     │
     ▼
 resolve dependencies (in order, cached per request)
     ├─ get_settings()
     ├─ get_db()            ──► yields AsyncSession ─┐ (cleanup after response)
     └─ get_current_user()  ──► needs token ──► 401 if bad
     │
     ▼
 validate params: path → int?  query → bool?  body → Pydantic model?   ──► 422 if bad
     │
     ▼
 your endpoint function (async def)  ──► raises HTTPException? ──► error JSON
     │ returns dict / model
     ▼
 response_model filters + serialises ──► JSON response ──► background tasks run
</pre>
</div>
<p>You write only the endpoint body. Parsing, validation, injection, serialisation and docs come from the signature.</p>

<h3>Where each parameter comes from</h3>
<div class="diagram">
<pre>
 @app.put("/projects/{project_id}")
 async def update(
     project_id: int,                          ◄── in the path template  → PATH
     notify: bool = False,                     ◄── simple type, not in path → QUERY  (?notify=true)
     body: ProjectUpdate,                      ◄── Pydantic model → JSON BODY
     x_request_id: str | None = Header(None),  ◄── explicit → HEADER
     user: User = Depends(get_current_user),   ◄── explicit → DEPENDENCY
 ): ...
</pre>
</div>

<h3>NestJS translation</h3>
<table>
  <thead><tr><th>NestJS</th><th>FastAPI</th></tr></thead>
  <tbody>
    <tr><td>Controller class</td><td><code>APIRouter</code> with functions</td></tr>
    <tr><td>DTO + class-validator</td><td>Pydantic <code>BaseModel</code> + <code>Field</code></td></tr>
    <tr><td><code>@Injectable()</code> provider</td><td>Any function used with <code>Depends</code></td></tr>
    <tr><td>Guard</td><td>Dependency that raises 401/403</td></tr>
    <tr><td>Interceptor / middleware</td><td>Middleware or dependency</td></tr>
    <tr><td>Exception filter</td><td><code>@app.exception_handler(MyError)</code></td></tr>
    <tr><td><code>onModuleInit</code> / <code>onModuleDestroy</code></td><td><code>lifespan</code> context manager</td></tr>
    <tr><td>ConfigModule</td><td><code>pydantic-settings</code> <code>BaseSettings</code></td></tr>
  </tbody>
</table>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"FastAPI is fast, so <code>async def</code> everywhere makes my API fast." Async only helps when every slow call inside is awaited on a non-blocking library. One sync DB call or <code>requests.get</code> in an <code>async def</code> endpoint blocks all requests at once. A plain <code>def</code> endpoint with blocking code is actually safer, because FastAPI runs it in a thread pool.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Hello API and running it</h3>
<pre><code class="language-python"># app/main.py
from fastapi import FastAPI

app = FastAPI(title="Homeowner API", version="0.1.0")

@app.get("/health")
async def health() -&gt; dict[str, str]:
    return {"status": "ok"}
</code></pre>
<pre><code class="language-text">uv init &amp;&amp; uv add "fastapi[standard]"      # includes uvicorn and the fastapi CLI
uv run fastapi dev app/main.py              # auto-reload, http://127.0.0.1:8000/docs
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2   # production-style
</code></pre>

<h3>2. Path, query and body parameters</h3>
<pre><code class="language-python">from typing import Annotated, Literal
from fastapi import FastAPI, Query, Path, Header
from pydantic import BaseModel, Field

class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    budget: float = Field(gt=0)
    status: Literal["planned", "active", "done"] = "planned"

@app.get("/projects/{project_id}")
async def get_project(project_id: Annotated[int, Path(ge=1)]):      # "/projects/abc" -&gt; 422
    ...

@app.get("/projects")
async def list_projects(
    status: Literal["planned", "active", "done"] | None = None,      # ?status=active
    limit: Annotated[int, Query(ge=1, le=100)] = 20,                 # ?limit=50
    cursor: str | None = None,
):
    ...

@app.post("/projects", status_code=201)
async def create_project(
    body: ProjectCreate,                                             # JSON body
    x_request_id: Annotated[str | None, Header()] = None,            # header "X-Request-Id"
):
    return {"id": 1, **body.model_dump()}
</code></pre>
<p><code>Annotated[type, extra]</code> is the modern style: the type stays clean for the type checker and the metadata goes to FastAPI.</p>

<h3>3. Pydantic models and validation</h3>
<pre><code class="language-python">from datetime import date
from decimal import Decimal
from pydantic import BaseModel, Field, EmailStr, field_validator, model_validator, ConfigDict

class Milestone(BaseModel):
    title: str
    due_date: date                        # "2026-03-01" is parsed to a date
    amount: Decimal = Field(gt=0, decimal_places=2)
    paid: bool = False

class PaymentScheduleIn(BaseModel):
    model_config = ConfigDict(extra="forbid")        # unknown fields -&gt; 422
    homeowner_email: EmailStr                        # needs the email-validator extra
    milestones: list[Milestone] = Field(min_length=1)

    @field_validator("milestones")
    @classmethod
    def sorted_by_date(cls, v: list[Milestone]) -&gt; list[Milestone]:
        return sorted(v, key=lambda m: m.due_date)

    @model_validator(mode="after")
    def no_duplicate_titles(self):
        titles = [m.title for m in self.milestones]
        if len(titles) != len(set(titles)):
            raise ValueError("milestone titles must be unique")
        return self

# Outside FastAPI, the same model validates any dict (files, LLM output, webhooks)
schedule = PaymentScheduleIn.model_validate(raw_dict)
schedule.model_dump(mode="json")      # back to JSON-safe dict (dates/decimals as strings)
</code></pre>
<p>A failed validation produces a 422 response with a list of errors, each with <code>loc</code> (where), <code>msg</code> and <code>type</code>. That is very easy for a frontend to show next to the right field.</p>

<h4>Input vs output models</h4>
<pre><code class="language-python">class UserIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12)

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)   # build from ORM objects
    id: int
    email: EmailStr

@app.post("/users", response_model=UserOut, status_code=201)
async def create_user(body: UserIn, db: DbSession):
    user = await users_repo.create(db, body)          # ORM object has password_hash
    return user                                        # response_model drops everything else
</code></pre>

<h3>4. Dependency injection with Depends</h3>
<pre><code class="language-python">from functools import lru_cache
from typing import Annotated
from collections.abc import AsyncIterator
from fastapi import Depends
from pydantic_settings import BaseSettings

class Settings(BaseSettings):            # reads env vars / .env automatically
    database_url: str
    jwt_secret: str
    anthropic_api_key: str
    jwt_audience: str = "homeowner-api"

@lru_cache
def get_settings() -&gt; Settings:
    return Settings()

async def get_db() -&gt; AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:       # one session per request
        yield session                           # code after yield = cleanup

SettingsDep = Annotated[Settings, Depends(get_settings)]
DbSession = Annotated[AsyncSession, Depends(get_db)]

@app.get("/projects")
async def list_projects(db: DbSession, settings: SettingsDep): ...
</code></pre>
<ul>
  <li>Dependencies are resolved per request and <strong>cached within that request</strong>: if two dependencies both need <code>get_db</code>, they get the same session.</li>
  <li>They can be nested: <code>get_current_user</code> depends on the token and the DB; <code>require_role("admin")</code> depends on <code>get_current_user</code>.</li>
  <li>Apply to a whole router: <code>APIRouter(dependencies=[Depends(get_current_user)])</code>, like a NestJS guard on a controller.</li>
</ul>

<h3>5. Async endpoints and shared clients (lifespan)</h3>
<pre><code class="language-python">from contextlib import asynccontextmanager
import httpx
from anthropic import AsyncAnthropic

@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    app.state.http = httpx.AsyncClient(timeout=10)
    app.state.llm = AsyncAnthropic(api_key=settings.anthropic_api_key, timeout=60, max_retries=2)
    yield                                    # app serves requests here
    await app.state.http.aclose()
    await app.state.llm.close()
    await engine.dispose()

app = FastAPI(lifespan=lifespan)

def get_llm(request: Request) -&gt; AsyncAnthropic:
    return request.app.state.llm
</code></pre>
<p>Create expensive clients once, not per request: connection pools are reused and startup cost is paid once. Exposing them through a dependency (<code>get_llm</code>) makes them easy to replace in tests.</p>

<h3>6. Auth: OAuth2 bearer + JWT</h3>
<pre><code class="language-python">import jwt                                   # PyJWT
from fastapi import HTTPException, status
from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")   # adds the lock icon in /docs

class CurrentUser(BaseModel):
    id: int
    role: Literal["homeowner", "staff", "admin"]

async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    settings: SettingsDep,
) -&gt; CurrentUser:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        claims = jwt.decode(
            token, settings.jwt_secret,
            algorithms=["HS256"],                 # pin the algorithm; never trust the header
            audience=settings.jwt_audience,
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError:
        raise unauthorized
    return CurrentUser(id=int(claims["sub"]), role=claims.get("role", "homeowner"))

CurrentUserDep = Annotated[CurrentUser, Depends(get_current_user)]

def require_role(*roles: str):
    async def checker(user: CurrentUserDep) -&gt; CurrentUser:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user
    return checker

@app.delete("/projects/{pid}", dependencies=[Depends(require_role("admin"))])
async def delete_project(pid: int): ...
</code></pre>
<p>With an enterprise identity provider (Entra ID, Okta, Auth0) you verify RS256 tokens against the provider's JWKS instead of a shared secret: <code>jwt.PyJWKClient(jwks_url).get_signing_key_from_jwt(token)</code>. See <a href="#/topic/api-auth-rbac">Auth &amp; RBAC</a> and <a href="#/topic/fde-integrations">Enterprise SSO</a>. Authorisation on <em>data</em> (does this project belong to this user?) still happens in the query, not just in the role check.</p>

<h3>7. Error handling</h3>
<pre><code class="language-python">from fastapi import Request
from fastapi.responses import JSONResponse

class NotFoundError(Exception):
    def __init__(self, what: str, ident: object):
        self.what, self.ident = what, ident

@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError):
    return JSONResponse(status_code=404,
                        content={"error": "not_found", "detail": f"{exc.what} {exc.ident} not found"})

@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    logger.exception("unhandled error", extra={"path": request.url.path})
    return JSONResponse(status_code=500, content={"error": "internal_error"})   # no stack trace

# In endpoints
if project is None:
    raise HTTPException(status_code=404, detail="Project not found")
</code></pre>
<p>Domain code raises domain exceptions (<code>NotFoundError</code>), and one handler maps them to HTTP. That keeps service functions reusable from scripts and workers, the same idea as NestJS exception filters.</p>

<h3>8. Background tasks</h3>
<pre><code class="language-python">from fastapi import BackgroundTasks

async def send_receipt(email: str, payment_id: int) -&gt; None:
    ...  # call email API with httpx

@app.post("/payments/{pid}/confirm")
async def confirm(pid: int, tasks: BackgroundTasks, user: CurrentUserDep):
    payment = await mark_paid(pid, user.id)
    tasks.add_task(send_receipt, payment.email, pid)    # runs after the response is sent
    return {"status": "confirmed"}
</code></pre>
<p>Good for small, best-effort work. If the process restarts, the task is lost and there is no retry. For anything that must happen (payment webhooks, long imports), push a job to a queue (Celery, ARQ, RQ, SQS) and process it in a worker.</p>

<h3>9. Database: SQLAlchemy 2.0 async + asyncpg</h3>
<pre><code class="language-python">from sqlalchemy import ForeignKey, String, Numeric, select
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

engine = create_async_engine(
    "postgresql+asyncpg://app:secret@db:5432/homeowner",   # from settings in real code
    pool_size=10, max_overflow=5, pool_pre_ping=True,
)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

class Base(DeclarativeBase): ...

class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(index=True)
    name: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(20))
    milestones: Mapped[list["Milestone"]] = relationship(back_populates="project")

class Milestone(Base):
    __tablename__ = "milestones"
    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))
    title: Mapped[str]
    amount: Mapped[float] = mapped_column(Numeric(12, 2))
    due_date: Mapped[date]
    paid: Mapped[bool] = mapped_column(default=False)
    project: Mapped[Project] = relationship(back_populates="milestones")

async def projects_for_owner(db: AsyncSession, owner_id: int) -&gt; list[Project]:
    result = await db.execute(
        select(Project).where(Project.owner_id == owner_id).order_by(Project.id)
    )
    return list(result.scalars())
</code></pre>
<ul>
  <li>Always filter by the owner in the query. That is your row-level authorisation.</li>
  <li>Lazy loading does not work in async sessions (it would need hidden I/O). Load relationships explicitly with <code>selectinload(Project.milestones)</code>.</li>
  <li>Use Alembic for migrations (<code>alembic revision --autogenerate</code>, <code>alembic upgrade head</code>), like TypeORM or Prisma migrations.</li>
  <li>For raw speed or simple scripts you can use <code>asyncpg</code> directly: <code>await conn.fetch("select * from projects where owner_id = $1", owner_id)</code>. Always use parameters, never string formatting. See <a href="#/topic/fde-sql">SQL for FDEs</a>.</li>
</ul>

<h3>10. Calling an LLM from an endpoint</h3>
<h4>Simple call</h4>
<pre><code class="language-python">from anthropic import AsyncAnthropic

class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)

@app.post("/summarise")
async def summarise(body: AskIn, llm: Annotated[AsyncAnthropic, Depends(get_llm)]):
    msg = await llm.messages.create(
        model="claude-sonnet-5-5",
        max_tokens=512,
        system="You summarise home renovation notes in three short bullet points.",
        messages=[{"role": "user", "content": body.question}],
    )
    text = "".join(b.text for b in msg.content if b.type == "text")
    return {"summary": text, "stop_reason": msg.stop_reason, "usage": msg.usage.model_dump()}
</code></pre>

<h4>Streaming to the client (Server-Sent Events)</h4>
<pre><code class="language-python">import json
from fastapi.responses import StreamingResponse

@app.post("/summarise/stream")
async def summarise_stream(body: AskIn, llm: Annotated[AsyncAnthropic, Depends(get_llm)]):
    async def events():
        try:
            async with llm.messages.stream(
                model="claude-sonnet-5-5",
                max_tokens=512,
                messages=[{"role": "user", "content": body.question}],
            ) as stream:
                async for text in stream.text_stream:
                    yield f"data: {json.dumps({'type': 'text', 'text': text})}\\n\\n"
            yield "data: {\\"type\\": \\"done\\"}\\n\\n"
        except Exception:
            yield "data: {\\"type\\": \\"error\\"}\\n\\n"     # headers are already sent; report in-band
    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache"})
</code></pre>
<p>Once streaming starts, the status code is already 200, so errors must be sent as an event. Validate and authorise <em>before</em> starting the stream.</p>

<h4>Tool calling (high level)</h4>
<ol>
  <li>Send the user message plus a list of tools, each with a <code>name</code>, a <code>description</code> and a JSON Schema <code>input_schema</code>.</li>
  <li>If the response has <code>stop_reason == "tool_use"</code>, read the <code>tool_use</code> blocks (<code>id</code>, <code>name</code>, <code>input</code>).</li>
  <li>Run each tool in your code, <strong>validating the input</strong> and applying the current user's permissions.</li>
  <li>Append the assistant message and a user message with <code>tool_result</code> blocks (matching <code>tool_use_id</code>), and call the model again.</li>
  <li>Stop when <code>stop_reason</code> is <code>"end_turn"</code>, or when you hit a max-iterations limit.</li>
</ol>
<p>The full loop is in the worked example below. For the theory, see <a href="#/topic/ai-agents-tools">Agents &amp; tools</a>.</p>

<h3>11. Testing with TestClient and pytest</h3>
<pre><code class="language-python"># tests/test_projects.py
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.deps import get_current_user, get_db, CurrentUser

@pytest.fixture
def client(fake_db):
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(id=7, role="homeowner")
    app.dependency_overrides[get_db] = lambda: fake_db
    with TestClient(app) as c:              # 'with' runs the lifespan
        yield c
    app.dependency_overrides.clear()

def test_list_projects_only_returns_mine(client):
    r = client.get("/projects")
    assert r.status_code == 200
    assert all(p["owner_id"] == 7 for p in r.json())

def test_create_project_validates_budget(client):
    r = client.post("/projects", json={"name": "Kitchen", "budget": -5})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"] == ["body", "budget"]

def test_requires_auth():
    app.dependency_overrides.clear()
    r = TestClient(app).get("/projects")
    assert r.status_code == 401
</code></pre>
<p>For fully async tests (for example with a real test database), use <code>httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")</code> with <code>pytest-asyncio</code> or <code>anyio</code>. See <a href="#/topic/test-api">API testing</a>.</p>

<h3>12. Project layout</h3>
<pre><code class="language-text">app/
├── main.py            # FastAPI(), lifespan, include_router, exception handlers
├── config.py          # Settings (pydantic-settings)
├── deps.py            # get_db, get_current_user, get_llm
├── db.py              # engine, SessionLocal, Base
├── models.py          # SQLAlchemy tables
├── schemas.py         # Pydantic in/out models
├── routers/
│   ├── projects.py    # APIRouter(prefix="/projects", tags=["projects"])
│   └── assistant.py
└── services/
    ├── projects.py    # business logic, no FastAPI imports
    └── assistant.py   # LLM loop + tools
tests/
alembic/
Dockerfile
pyproject.toml / uv.lock
</code></pre>

<h3>13. Dockerising</h3>
<pre><code class="language-text"># Dockerfile
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.5 /uv /usr/local/bin/uv
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project     # cached layer: deps only

COPY app ./app
RUN uv sync --frozen --no-dev

RUN useradd --create-home appuser
USER appuser
EXPOSE 8000
CMD ["/app/.venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
</code></pre>
<ul>
  <li>Copy the lock file before the code so dependency layers are cached.</li>
  <li>Run as a non-root user. Pass secrets as env vars from the platform, never bake them in.</li>
  <li>Scale with more container replicas (Kubernetes, ECS, Azure Container Apps), or a few <code>--workers</code> per container. Run Alembic migrations as a separate step, not on every worker start.</li>
  <li>Add a <code>/health</code> endpoint for the load balancer. See <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a> and <a href="#/topic/fde-deployment-playbook">Deployment playbook</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Worked mini-project — "Homeowner assistant" API in FastAPI</h3>
<p><em>Goal:</em> a homeowner logs in and can (1) list their renovation projects, (2) see the payment schedule of one project, and (3) ask an assistant questions such as "When is my next payment and how much is it?". The assistant uses <strong>read-only tools scoped to the logged-in homeowner</strong>, and falls back to a simple rule-based answer if the LLM is unavailable.</p>

<div class="diagram">
<pre>
 GET  /projects                      ──► projects for user.id (SQL filtered by owner_id)
 GET  /projects/{id}/payments        ──► milestones, 404 if not owner's project
 POST /assistant/ask   {question}    ──► Claude + tools ─┬─ list_projects()            (read-only)
                                                         ├─ get_payment_schedule(pid)  (read-only)
                                                         └─ user.id comes from the JWT,
                                                            NEVER from the model's input
                       LLM error/timeout ──► rule-based fallback answer
</pre>
</div>

<h4>Step 1 — Schemas</h4>
<pre><code class="language-python"># app/schemas.py
from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    status: Literal["planned", "active", "done"]

class MilestoneOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    due_date: date
    amount: Decimal
    paid: bool

class PaymentScheduleOut(BaseModel):
    project_id: int
    milestones: list[MilestoneOut]
    total: Decimal
    outstanding: Decimal

class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=1000)

class AskOut(BaseModel):
    answer: str
    source: Literal["llm", "fallback"]
    tools_used: list[str] = []
</code></pre>

<h4>Step 2 — Service layer (plain functions, owner-scoped)</h4>
<pre><code class="language-python"># app/services/projects.py
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Project
from app.schemas import ProjectOut, MilestoneOut, PaymentScheduleOut

class NotFoundError(Exception): ...

async def list_projects(db: AsyncSession, owner_id: int) -&gt; list[ProjectOut]:
    rows = await db.scalars(select(Project).where(Project.owner_id == owner_id).order_by(Project.id))
    return [ProjectOut.model_validate(p) for p in rows]

async def payment_schedule(db: AsyncSession, owner_id: int, project_id: int) -&gt; PaymentScheduleOut:
    project = await db.scalar(
        select(Project)
        .where(Project.id == project_id, Project.owner_id == owner_id)   # ownership in the query
        .options(selectinload(Project.milestones))
    )
    if project is None:
        raise NotFoundError(f"project {project_id}")    # same error for "missing" and "not yours"
    ms = sorted(project.milestones, key=lambda m: m.due_date)
    return PaymentScheduleOut(
        project_id=project.id,
        milestones=[MilestoneOut.model_validate(m) for m in ms],
        total=sum((m.amount for m in ms), start=Decimal("0")),
        outstanding=sum((m.amount for m in ms if not m.paid), start=Decimal("0")),
    )
</code></pre>
<p>Returning 404 both for "does not exist" and "belongs to someone else" avoids leaking which project IDs exist.</p>

<h4>Step 3 — Routes</h4>
<pre><code class="language-python"># app/routers/projects.py
from fastapi import APIRouter, HTTPException
from app.deps import CurrentUserDep, DbSession
from app.services import projects as svc

router = APIRouter(prefix="/projects", tags=["projects"])

@router.get("", response_model=list[ProjectOut])
async def get_projects(user: CurrentUserDep, db: DbSession):
    return await svc.list_projects(db, user.id)

@router.get("/{project_id}/payments", response_model=PaymentScheduleOut)
async def get_payments(project_id: int, user: CurrentUserDep, db: DbSession):
    try:
        return await svc.payment_schedule(db, user.id, project_id)
    except svc.NotFoundError:
        raise HTTPException(status_code=404, detail="Project not found")
</code></pre>

<h4>Step 4 — Read-only tools, bound to the current user</h4>
<pre><code class="language-python"># app/services/assistant.py
import json
from pydantic import BaseModel, ValidationError

TOOLS = [
    {
        "name": "list_projects",
        "description": "List the current homeowner's renovation projects with id, name and status. "
                       "Use this first when the user does not say which project they mean.",
        "input_schema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "get_payment_schedule",
        "description": "Get milestones, due dates, amounts, paid flags, total and outstanding amount "
                       "for one of the current homeowner's projects.",
        "input_schema": {
            "type": "object",
            "properties": {"project_id": {"type": "integer", "description": "Project id from list_projects"}},
            "required": ["project_id"],
            "additionalProperties": False,
        },
    },
]

class ScheduleArgs(BaseModel):
    project_id: int

async def run_tool(name: str, raw_input: dict, *, db, owner_id: int) -&gt; str:
    """Executes a tool for THIS owner only. Returns JSON text for the model."""
    try:
        if name == "list_projects":
            data = await list_projects(db, owner_id)
            return json.dumps([p.model_dump(mode="json") for p in data])
        if name == "get_payment_schedule":
            args = ScheduleArgs.model_validate(raw_input)          # never trust model input
            data = await payment_schedule(db, owner_id, args.project_id)
            return data.model_dump_json()
        return json.dumps({"error": f"unknown tool {name}"})
    except (ValidationError, NotFoundError) as e:
        return json.dumps({"error": str(e)})                     # model can recover and ask again
</code></pre>
<p>Notice what is <em>not</em> in the tool schema: there is no <code>owner_id</code> or <code>user_id</code>. The model cannot ask for another homeowner's data, because the owner comes from the verified JWT. There are no write tools, so a prompt injection cannot change anything.</p>

<h4>Step 5 — The tool-calling loop with a fallback</h4>
<pre><code class="language-python">import anthropic
from anthropic import AsyncAnthropic

SYSTEM = (
    "You are a helpful assistant for a home renovation company. "
    "Answer only questions about the homeowner's own projects and payments, using the tools. "
    "If the tools do not contain the answer, say you don't know and suggest contacting their project manager. "
    "Amounts are in INR. Be brief."
)
MAX_STEPS = 5

async def ask_assistant(question: str, *, llm: AsyncAnthropic, db, owner_id: int) -&gt; AskOut:
    messages = [{"role": "user", "content": question}]
    used: list[str] = []
    try:
        for _ in range(MAX_STEPS):
            resp = await llm.messages.create(
                model="claude-sonnet-5-5",
                max_tokens=800,
                system=SYSTEM,
                tools=TOOLS,
                messages=messages,
            )
            if resp.stop_reason != "tool_use":
                text = "".join(b.text for b in resp.content if b.type == "text").strip()
                return AskOut(answer=text or "Sorry, I could not find an answer.", source="llm", tools_used=used)

            messages.append({"role": "assistant", "content": resp.content})   # keep tool_use blocks
            results = []
            for block in resp.content:
                if block.type == "tool_use":
                    used.append(block.name)
                    output = await run_tool(block.name, block.input, db=db, owner_id=owner_id)
                    results.append({"type": "tool_result", "tool_use_id": block.id, "content": output})
            messages.append({"role": "user", "content": results})
        return AskOut(answer="That took too many steps. Please ask a more specific question.",
                      source="llm", tools_used=used)
    except (anthropic.APIConnectionError, anthropic.APITimeoutError,
            anthropic.RateLimitError, anthropic.InternalServerError):
        return await rule_based_answer(question, db=db, owner_id=owner_id)

async def rule_based_answer(question: str, *, db, owner_id: int) -&gt; AskOut:
    """Offline fallback: handle the most common intent without the LLM."""
    q = question.lower()
    if "payment" in q or "due" in q or "pay" in q:
        projects = await list_projects(db, owner_id)
        upcoming = []
        for p in projects:
            sched = await payment_schedule(db, owner_id, p.id)
            upcoming += [(m.due_date, p.name, m) for m in sched.milestones if not m.paid]
        if upcoming:
            due, name, m = min(upcoming, key=lambda t: t[0])
            return AskOut(answer=f"Your next payment is {m.amount} INR for '{m.title}' on {name}, due {due}.",
                          source="fallback", tools_used=["get_payment_schedule"])
        return AskOut(answer="You have no unpaid milestones.", source="fallback")
    return AskOut(answer="The assistant is busy right now. You can still view your projects and payments.",
                  source="fallback")
</code></pre>

<h4>Step 6 — The endpoint</h4>
<pre><code class="language-python"># app/routers/assistant.py
from fastapi import APIRouter, Depends
from typing import Annotated
from anthropic import AsyncAnthropic
from app.deps import CurrentUserDep, DbSession, get_llm
from app.schemas import AskIn, AskOut
from app.services.assistant import ask_assistant

router = APIRouter(prefix="/assistant", tags=["assistant"])

@router.post("/ask", response_model=AskOut)
async def ask(body: AskIn, user: CurrentUserDep, db: DbSession,
              llm: Annotated[AsyncAnthropic, Depends(get_llm)]):
    return await ask_assistant(body.question, llm=llm, db=db, owner_id=user.id)
</code></pre>

<h4>Step 7 — Tests with a fake LLM</h4>
<pre><code class="language-python">from types import SimpleNamespace as NS

class FakeLLM:
    """Scripted responses: first ask for a tool, then answer."""
    def __init__(self, replies): self.replies = list(replies); self.calls = []
    @property
    def messages(self): return self
    async def create(self, **kwargs):
        self.calls.append(kwargs)
        return self.replies.pop(0)

def test_assistant_uses_owner_scoped_tool(client_with, seeded_db):
    fake = FakeLLM([
        NS(stop_reason="tool_use", content=[NS(type="tool_use", id="t1", name="get_payment_schedule",
                                                input={"project_id": 99})]),   # 99 belongs to someone else
        NS(stop_reason="end_turn", content=[NS(type="text", text="I can't find that project.")]),
    ])
    client = client_with(user_id=7, llm=fake)
    r = client.post("/assistant/ask", json={"question": "Show payments for project 99"})
    assert r.status_code == 200
    tool_result = fake.calls[1]["messages"][-1]["content"][0]["content"]
    assert "not" in tool_result.lower()          # tool refused: project 99 is not owner 7's
    assert r.json()["source"] == "llm"

def test_fallback_when_llm_down(client_with, seeded_db):
    class DownLLM:
        @property
        def messages(self): return self
        async def create(self, **kw):
            raise anthropic.APIConnectionError(request=httpx.Request("POST", "https://x"))
    r = client_with(user_id=7, llm=DownLLM()).post("/assistant/ask", json={"question": "When is my next payment?"})
    assert r.json()["source"] == "fallback"
</code></pre>
<p>These tests prove the two things that matter most for this feature: the model cannot reach another homeowner's data, and the user still gets a useful answer when the LLM is down. Nothing calls the real API, so the suite is fast and free.</p>

<h4>How to talk about it</h4>
<ul>
  <li><strong>Security:</strong> the identity comes from the token, tools are read-only, inputs are validated with Pydantic, ownership is enforced in SQL.</li>
  <li><strong>Reliability:</strong> one shared async client with timeouts and SDK retries; a step limit on the loop; a rule-based fallback.</li>
  <li><strong>Quality:</strong> log the question, tools used, stop reason, tokens and latency per request, and build a small eval set from real questions. See <a href="#/topic/ai-evals">Evals</a>.</li>
  <li><strong>Next steps:</strong> stream the final answer with <code>messages.stream</code>; add prompt caching for the system prompt and tool list; add retrieval over contract documents with <a href="#/topic/ai-rag">RAG</a>.</li>
</ul>

<h3>Example 2 — Webhook receiver with signature check and background processing</h3>
<pre><code class="language-python">import hmac, hashlib
from fastapi import Request, HTTPException, BackgroundTasks

@app.post("/webhooks/crm", status_code=202)
async def crm_webhook(request: Request, tasks: BackgroundTasks, settings: SettingsDep):
    raw = await request.body()                               # verify the RAW bytes
    sent = request.headers.get("X-Signature", "")
    expected = hmac.new(settings.webhook_secret.encode(), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sent, expected):              # constant-time compare
        raise HTTPException(status_code=401, detail="bad signature")
    event = CrmEvent.model_validate_json(raw)
    if await already_processed(event.id):                    # idempotency: webhooks are retried
        return {"status": "duplicate"}
    tasks.add_task(process_event, event)                     # or enqueue to a durable queue
    return {"status": "accepted"}
</code></pre>

<h3>Example 3 — Pagination response model</h3>
<pre><code class="language-python">from typing import Generic, TypeVar
T = TypeVar("T")

class Page(BaseModel, Generic[T]):
    items: list[T]
    next_cursor: str | None

@app.get("/projects", response_model=Page[ProjectOut])
async def list_projects(user: CurrentUserDep, db: DbSession,
                        limit: Annotated[int, Query(ge=1, le=100)] = 20, after_id: int = 0):
    rows = list(await db.scalars(
        select(Project).where(Project.owner_id == user.id, Project.id &gt; after_id)
        .order_by(Project.id).limit(limit + 1)))             # fetch one extra to know if more exist
    has_more = len(rows) &gt; limit
    rows = rows[:limit]
    return Page(items=rows, next_cursor=str(rows[-1].id) if has_more else None)
</code></pre>

<h3>Example 4 — Running it locally with Postgres</h3>
<pre><code class="language-text"># docker-compose.yml
services:
  db:
    image: postgres:16
    environment: { POSTGRES_USER: app, POSTGRES_PASSWORD: secret, POSTGRES_DB: homeowner }
    ports: ["5432:5432"]
  api:
    build: .
    environment:
      DATABASE_URL: postgresql+asyncpg://app:secret@db:5432/homeowner
      JWT_SECRET: dev-only-secret
      ANTHROPIC_API_KEY: (set in your shell or .env, never commit)
    ports: ["8000:8000"]
    depends_on: [db]
</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Path vs query confusion</h3>
<p>A parameter is a path parameter only if its name appears in the route template. Misspell it (<code>/projects/{pid}</code> with an argument called <code>project_id</code>) and FastAPI silently treats it as a required query parameter, so every call returns 422.</p>

<h3>2. Route order</h3>
<p><code>/projects/{project_id}</code> declared before <code>/projects/summary</code> captures "summary" as an id and returns 422. Declare fixed paths first.</p>

<h3>3. Optional vs required</h3>
<p><code>x: str | None</code> without a default is still <em>required</em> in Pydantic v2 (it must be sent, but may be null). Give it <code>= None</code> to make it optional.</p>

<h3>4. Errors after streaming has started</h3>
<p>With <code>StreamingResponse</code>, the 200 status and headers are sent with the first chunk. Auth and validation must happen before the generator starts, and later errors must be sent as an in-stream event. Also handle client disconnects so you stop paying for tokens nobody reads.</p>

<h3>5. Decimal and datetime in JSON</h3>
<p>Pydantic serialises <code>Decimal</code> as a string in JSON mode by default, which can surprise a frontend expecting numbers. Decide the contract (string for money is safer) and document it. Always return timezone-aware datetimes.</p>

<h3>6. Lazy loading in async SQLAlchemy</h3>
<p>Accessing <code>project.milestones</code> without loading it first raises a <code>MissingGreenlet</code> error in async code. Use <code>selectinload</code> or <code>joinedload</code> in the query.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>7. Blocking calls in <code>async def</code></h3>
<p>The most common FastAPI bug. <code>requests</code>, the sync Anthropic client, <code>psycopg2</code>, <code>time.sleep</code> or heavy CPU work inside <code>async def</code> stalls every request. Use async libraries, <code>def</code> endpoints, or <code>await asyncio.to_thread(fn)</code>.</p>

<h3>8. Creating clients per request</h3>
<p><code>AsyncAnthropic()</code>, <code>httpx.AsyncClient()</code> or <code>create_async_engine()</code> inside the endpoint throws away connection pools and leaks sockets. Create once in <code>lifespan</code> and inject.</p>

<h3>9. Returning ORM objects without <code>response_model</code></h3>
<p>Returning a SQLAlchemy user without an output model can leak <code>password_hash</code> or internal fields. Always set <code>response_model</code> or a return type that is a Pydantic model.</p>

<h3>10. Trusting the model's tool input for identity</h3>
<p>A tool with a <code>user_id</code> parameter lets a prompt injection ask for someone else's data. Bind identity from the verified token in your code, validate tool inputs with Pydantic, and keep tools read-only unless a human confirms a write.</p>

<h3>11. Weak JWT checks</h3>
<p>Not pinning <code>algorithms</code>, skipping audience or issuer, or not requiring <code>exp</code>. Also: checking the role but not ownership. Every query must filter by the user or tenant.</p>

<h3>12. BackgroundTasks for critical work</h3>
<p>Background tasks die with the process and have no retries. Use a durable queue for payments, emails that must be sent, or long imports.</p>

<h3>13. Leaking dependency overrides between tests</h3>
<p><code>app.dependency_overrides</code> is global. Forgetting <code>clear()</code> makes tests pass or fail depending on order. Set and clear them in a fixture.</p>

<h3>14. Unbounded LLM loops and inputs</h3>
<p>No step limit on the tool loop, no <code>max_tokens</code>, and no length limit on the question means one user can run up a large bill. Cap all three and add rate limiting per user.</p>

<h3>15. Running migrations on app start with many workers</h3>
<p>Four uvicorn workers each running <code>alembic upgrade</code> at boot can race. Run migrations as a separate deployment step.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. How does FastAPI know whether a parameter is from the path, the query or the body?</div>
  <div class="qa-answer">
    <p>From the signature. If the name appears in the route template, it is a path parameter. If it is a simple type (int, str, bool, enum, list of those) and not in the path, it is a query parameter. If it is a Pydantic model, it is the JSON body. You can be explicit with <code>Path()</code>, <code>Query()</code>, <code>Body()</code>, <code>Header()</code> and <code>Cookie()</code>, usually inside <code>Annotated</code>. Each value is converted and validated, and failures come back as a 422 with the exact location.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain dependency injection in FastAPI and compare it with NestJS.</div>
  <div class="qa-answer">
    <p>In FastAPI a dependency is any callable passed to <code>Depends</code>. FastAPI calls it for each request, resolves its own parameters (which may be other dependencies), caches the result for that request and injects it. A dependency that uses <code>yield</code> runs cleanup after the response, which is how a DB session is closed. NestJS has an IoC container with providers registered in modules and singleton scope by default. FastAPI has no container and no modules; it is lighter but less structured. Guards become dependencies that raise 401 or 403. In tests, <code>app.dependency_overrides</code> replaces any dependency, similar to overriding a provider in a NestJS testing module.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. When do you use <code>async def</code> and when plain <code>def</code> for an endpoint?</div>
  <div class="qa-answer">
    <p><code>async def</code> when everything slow inside is awaitable: httpx.AsyncClient, asyncpg or async SQLAlchemy, the async Anthropic client. It runs on the event loop and scales well for I/O. Plain <code>def</code> when I must call blocking libraries; FastAPI runs it in a thread pool so it does not block the loop. The mistake to avoid is blocking code inside <code>async def</code>. For CPU-heavy work I move it to a worker process or queue.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do Pydantic models help beyond validation?</div>
  <div class="qa-answer">
    <p>They coerce types (a date string becomes a <code>date</code>), give structured errors, generate the OpenAPI schema and docs, and serialise output. Separate input and output models give a security boundary: the output model decides exactly which fields leave the API. Outside FastAPI, I use the same models to validate files, webhooks, config through <code>pydantic-settings</code>, and LLM outputs or tool inputs.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. How would you implement JWT auth and role-based access?</div>
  <div class="qa-answer">
    <p><code>OAuth2PasswordBearer</code> extracts the Bearer token. A <code>get_current_user</code> dependency decodes it with PyJWT, pinning the algorithm and checking <code>exp</code>, audience and issuer; for an enterprise IdP it verifies RS256 against the JWKS. It returns a small user model or raises 401 with a <code>WWW-Authenticate</code> header. A <code>require_role(...)</code> factory returns a dependency that raises 403. Roles are not enough on their own, so every query also filters by user or tenant id, which is the row-level check.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. How do you structure error handling?</div>
  <div class="qa-answer">
    <p>Service code raises domain exceptions (<code>NotFoundError</code>, <code>ConflictError</code>, <code>PermissionDenied</code>). Exception handlers registered with <code>@app.exception_handler</code> map them to HTTP status codes and a consistent JSON shape. Inside endpoints I use <code>HTTPException</code> for simple cases. A catch-all handler logs the stack trace with a request id and returns a generic 500. Validation errors stay as FastAPI's 422, or I customise <code>RequestValidationError</code> if the customer needs a specific format.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. How would you call an LLM from a FastAPI endpoint safely in production?</div>
  <div class="qa-answer">
    <p>Create one <code>AsyncAnthropic</code> client in <code>lifespan</code> with a timeout and SDK retries, and inject it through a dependency. Validate and limit the user input, set <code>max_tokens</code>, and put a step limit on any tool loop. Stream long answers with <code>messages.stream</code> and a <code>StreamingResponse</code>, sending errors as in-band events. Log model, stop reason, token usage and latency per request. Catch connection, timeout and rate-limit errors and return a fallback. Rate limit per user, and keep the API key in the platform's secret store.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. Walk me through tool calling with the Anthropic API.</div>
  <div class="qa-answer">
    <p>I pass tool definitions, each with a name, a clear description and a JSON Schema for its input. If the response stops with <code>stop_reason</code> <code>"tool_use"</code>, I take each <code>tool_use</code> block, validate its input with Pydantic, run the tool in my code with the current user's permissions, and send back <code>tool_result</code> blocks with the matching <code>tool_use_id</code>, after appending the assistant turn. I loop until the stop reason is <code>"end_turn"</code> or I hit a step limit. In my homeowner assistant prototype, built with Fastify, the tools were read-only and scoped to the logged-in homeowner, with a rule-based offline fallback. I would keep the same design in FastAPI.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you connect FastAPI to PostgreSQL?</div>
  <div class="qa-answer">
    <p>SQLAlchemy 2.0 async with the asyncpg driver: <code>create_async_engine("postgresql+asyncpg://...")</code> with a sized pool and <code>pool_pre_ping</code>, an <code>async_sessionmaker</code>, and a <code>get_db</code> dependency that yields one session per request. Models use <code>Mapped</code> and <code>mapped_column</code>; queries use <code>select()</code>; relationships are loaded explicitly with <code>selectinload</code>, because lazy loading does not work in async. Alembic handles migrations as a separate deploy step. For a small script I might use asyncpg directly with <code>$1</code> parameters.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you test a FastAPI app?</div>
  <div class="qa-answer">
    <p>pytest with <code>TestClient(app)</code> inside a <code>with</code> block so the lifespan runs. In a fixture I set <code>app.dependency_overrides</code> for the current user, the DB session and the LLM client, and clear them afterwards. I test the contract: status codes, 422 on bad input, 401 without a token, 404 for another user's resource, and the response shape. Service functions get plain unit tests. For async integration tests I use <code>httpx.AsyncClient</code> with <code>ASGITransport</code> against a real test Postgres, often in a container.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. BackgroundTasks vs a task queue: when do you use which?</div>
  <div class="qa-answer">
    <p><code>BackgroundTasks</code> run in the same process after the response is sent. They are fine for small best-effort work like a non-critical notification or cache warm-up. They have no persistence, retries or visibility, and they compete with requests for resources. For anything that must happen or takes long, such as webhooks into a payment flow, large imports or LLM batch jobs, I enqueue a job to Celery, ARQ, RQ or a cloud queue and process it in a separate worker with retries and idempotency.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How would you deploy a FastAPI service at a customer?</div>
  <div class="qa-answer">
    <p>A slim Python image with dependencies installed from the lock file in a cached layer, running uvicorn as a non-root user, with a <code>/health</code> endpoint. Config and secrets come from env vars injected by the platform (Kubernetes secrets, Azure Key Vault, AWS Secrets Manager). I scale with replicas behind a load balancer, run migrations as a separate job, ship structured logs with request ids, and add CI that runs tests and builds the image. If they have a platform team, I follow their deployment templates instead of inventing my own.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. You built backends in NestJS. Why would you choose FastAPI for a customer project, or not?</div>
  <div class="qa-answer">
    <p>I would choose FastAPI when the work is data or AI heavy, because the Python ecosystem (pandas, the LLM SDKs, eval tools) is right there, or when the customer's team already works in Python. It is quick to build, and validation and docs come for free. I would stay with NestJS or the customer's existing stack when their team is TypeScript and will own the code, or when the project is large enough that NestJS's modules and structure help. The deciding factor is usually who maintains it after I leave.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Separate input and output Pydantic models; <code>response_model</code> on every route.</li>
    <li>Knows the async/blocking trap and how to avoid it.</li>
    <li>Auth as dependencies, with ownership enforced in queries, not just role checks.</li>
    <li>Shared clients created in lifespan and injected, so they can be overridden in tests.</li>
    <li>LLM tools that are read-only, validated and scoped to the verified user, with limits and a fallback.</li>
    <li>Tests that cover 401/403/404/422 paths, not just the happy path.</li>
  </ul>
</div>
` },

  ]
});
