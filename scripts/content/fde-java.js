window.PREP_SITE.registerTopic({
  id: "fde-java",
  module: "fde-code",
  title: "Java Essentials for FDEs",
  estimatedReadTime: "50 min",
  tags: ["fde","java","spring-boot","jpa","maven","gradle","junit","mockito","jackson","concurrency","streams","kotlin","typescript"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Java is not my main language, but I can work in a Java codebase. I read it the way I read TypeScript: find the entry point, follow one request from the controller to the service to the repository, and check the types at each step. I have written Kotlin for Android native modules, so the JVM, Gradle, classes, interfaces and generics are familiar.</p>
  <p class="interview-say-why"><span>Why it matters</span> Many enterprise customers run Java and Spring backends. An FDE does not need to be a Java expert, but must be able to read the code, find where the integration goes, make a small safe change and debug it from logs.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's my approach. I can walk through how a Spring Boot request flows, or how I'd add a small endpoint with a test, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Java is TypeScript with nominal types, checked exceptions, null everywhere and a framework (Spring) that wires objects for you.</strong> Learn to read a request path (controller → service → repository), the build file (pom.xml or build.gradle), the config (application.yml) and a stack trace, and you can be useful on day one.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Types are nominal, not structural.</strong> A class only implements an interface if it says <code>implements</code>. In TS, the same shape is enough.</li>
    <li><strong>Records</strong> (Java 16+) are immutable data classes, like a Kotlin <code>data class</code>. <strong>Enums</strong> are real classes and can hold fields and methods.</li>
    <li><strong>Generics are erased at runtime</strong>, like TS. No primitives in generics: <code>List&lt;Integer&gt;</code>, not <code>List&lt;int&gt;</code>.</li>
    <li><strong>Any reference can be null.</strong> There is no <code>?</code> in the type. <code>Optional&lt;T&gt;</code> is for return values only. Use <code>Objects.requireNonNull</code> at boundaries.</li>
    <li><strong>Collections:</strong> <code>ArrayList</code> by default, <code>HashMap</code> for maps, <code>HashSet</code> for sets. <code>List.of(...)</code> is immutable and throws on <code>add</code>.</li>
    <li><strong>Streams</strong> are lazy pipelines (<code>filter</code>, <code>map</code>, <code>collect</code>) like JS array methods, but they run only when a terminal operation is called and can be used once.</li>
    <li><strong>Checked exceptions</strong> (<code>IOException</code>) must be caught or declared. Unchecked ones (<code>RuntimeException</code>) need not be. Spring code mostly uses unchecked.</li>
    <li><strong>== vs equals:</strong> <code>==</code> compares references. Use <code>.equals()</code> for strings and objects. Override <code>equals</code> and <code>hashCode</code> together, or use a record.</li>
    <li><strong>Concurrency:</strong> <code>ExecutorService</code> for thread pools, <code>CompletableFuture</code> for promise-like chains, <strong>virtual threads</strong> (Java 21) for cheap blocking I/O at scale.</li>
    <li><strong>Spring Boot:</strong> <code>@RestController</code> (HTTP), <code>@Service</code> (logic), <code>@Repository</code> / Spring Data JPA (DB). The container creates these beans and injects them through constructors.</li>
    <li><strong>Config</strong> lives in <code>application.yml</code> with profiles (<code>application-prod.yml</code>) and environment variable overrides.</li>
    <li><strong>HTTP and JSON:</strong> <code>java.net.http.HttpClient</code> or Spring <code>RestClient</code> / <code>WebClient</code>. Jackson's <code>ObjectMapper</code> maps JSON to classes and records.</li>
    <li><strong>Tests:</strong> JUnit 5 (<code>@Test</code>, <code>assertEquals</code>) plus Mockito (<code>mock</code>, <code>when(...).thenReturn(...)</code>, <code>verify</code>). Run with <code>mvn test</code> or <code>./gradlew test</code>.</li>
    <li><strong>Stack traces:</strong> read the top line for the exception type and message, then find the first frame in the customer's own package. For wrapped errors, read the last <code>Caused by:</code>.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Writing TypeScript in Java syntax.</strong> Comparing strings with <code>==</code>, assuming a field cannot be null because "it is always set", catching <code>Exception</code> and swallowing it, or calling <code>new</code> on a Spring service instead of injecting it (its dependencies will be null). Fix: follow the patterns already in the customer's codebase, use <code>.equals()</code>, check nulls at boundaries, and let Spring inject beans through the constructor.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"In a Java codebase I'm unfamiliar with, I start with the build file and application.yml, then trace one real request from the controller down to the database before I change anything."</div>
  <div class="revision-say">"I've written Kotlin native modules for Android, including a WorkManager-based outbox with retries, so the JVM, Gradle and the idea of retrying failed work with backoff are not new to me. The Java syntax and Spring conventions are what I'm learning."</div>
  <div class="revision-say">"I keep my changes small and match the existing style, and I add a JUnit test next to the change so the customer's team can trust it without trusting me."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why an FDE needs some Java</h3>
<ul>
  <li><strong>The customer's backend is often Java.</strong> Banks, insurers, telecoms, retailers and logistics firms run large Spring Boot or older Java EE systems. Your integration (see <a href="#/topic/fde-integrations">Integrations</a>) has to call into it, or be called by it.</li>
  <li><strong>You must read before you write.</strong> Most of the time you are not writing a new Java service. You are finding the right API to call, the right config value, or the reason a request fails.</li>
  <li><strong>Small changes ship faster than big ones.</strong> Adding one endpoint, one client class or one webhook handler inside their codebase is often faster than standing up a new service, and easier for them to approve.</li>
  <li><strong>Credibility.</strong> If you can open their repo, run the tests and point to the exact line that returns a 500, the customer's engineers will trust you. See <a href="#/topic/fde-role">The FDE Role</a>.</li>
</ul>

<h3>What "enough Java" means for an FDE</h3>
<table>
  <thead><tr><th>Level</th><th>You can…</th><th>Target for you</th></tr></thead>
  <tbody>
    <tr><td>1. Read</td><td>Follow a request through controller, service and repository. Understand types, annotations and config.</td><td>Must have</td></tr>
    <tr><td>2. Run and debug</td><td>Build with Maven or Gradle, run tests, start the app locally, read stack traces and logs.</td><td>Must have</td></tr>
    <tr><td>3. Change safely</td><td>Add a field, an endpoint, a client or a test that matches the existing style.</td><td>Must have</td></tr>
    <tr><td>4. Design</td><td>Choose transaction boundaries, tune JPA fetching, design thread pools.</td><td>Nice to have; ask their team</td></tr>
  </tbody>
</table>

<h3>How Java compares to what you know</h3>
<ul>
  <li><strong>From TypeScript:</strong> you already think in types, interfaces and generics (see <a href="#/topic/ts-type-system">TS Type System</a> and <a href="#/topic/ts-generics">TS Generics</a>). The big differences: nominal typing, no union types, no <code>undefined</code>, and the type checker is not optional.</li>
  <li><strong>From Kotlin:</strong> same JVM, same libraries, same Gradle. Kotlin is a shorter Java. What Kotlin hides, Java makes you write: <code>new</code>, semicolons, getters, explicit types (or <code>var</code>), and no null safety in the type system.</li>
</ul>

<h3>Which Java version?</h3>
<p>Check the build file first. Many enterprises run <strong>Java 17</strong> (a long-term support release). Newer projects use <strong>Java 21</strong> (records, pattern matching for <code>switch</code>, virtual threads). Some legacy systems are still on <strong>Java 8 or 11</strong>, which have no records and no <code>var</code> in Java 8. Write code that compiles on their version, not yours.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>A Spring Boot request, end to end</h3>
<div class="diagram">
<pre>
 HTTP request  POST /api/orders   (JSON body, Authorization: Bearer ...)
      │
      ▼
 Security filter chain   ── 401/403 here if the token or role is wrong
      │
      ▼
 DispatcherServlet ── finds the @RestController method by path + verb
      │
      ▼
 @RestController  OrderController.create(@RequestBody @Valid CreateOrderRequest req)
      │   Jackson turns JSON into the request record; @Valid checks it (400 if bad)
      ▼
 @Service  OrderService.create(...)      @Transactional: one DB transaction
      │   business rules, calls other services and external APIs
      ▼
 @Repository  OrderRepository extends JpaRepository&lt;Order, Long&gt;
      │   Hibernate generates SQL from the @Entity class
      ▼
 Database (Postgres / Oracle / MySQL)
      │
      ▼
 Return value → Jackson → JSON response; exceptions → @ControllerAdvice → error JSON
</pre>
</div>

<h3>Where things live in a project</h3>
<div class="diagram">
<pre>
 order-service/
 ├── pom.xml  or  build.gradle(.kts)      ← dependencies, Java version, plugins
 ├── src/main/java/com/acme/orders/
 │   ├── OrdersApplication.java           ← @SpringBootApplication, main()
 │   ├── api/OrderController.java         ← HTTP layer
 │   ├── api/dto/CreateOrderRequest.java  ← request/response records
 │   ├── service/OrderService.java        ← business logic
 │   ├── domain/Order.java                ← @Entity (DB table)
 │   ├── repo/OrderRepository.java        ← Spring Data interface
 │   ├── client/PaymentClient.java        ← calls to other services
 │   └── config/SecurityConfig.java       ← @Configuration beans
 ├── src/main/resources/
 │   ├── application.yml                  ← config; application-prod.yml per profile
 │   └── db/migration/V3__add_status.sql  ← Flyway or Liquibase migrations
 └── src/test/java/com/acme/orders/       ← same package layout, *Test.java
</pre>
</div>

<h3>The three ideas that explain most of Spring</h3>
<ul>
  <li><strong>Beans and dependency injection.</strong> Spring creates one instance (a "bean") of each annotated class at startup and passes it into constructors that ask for it. You never call <code>new OrderService(...)</code> yourself. Think of it as a global registry plus automatic wiring. React context is the closest idea you know, but resolved once at startup.</li>
  <li><strong>Annotations are configuration.</strong> <code>@GetMapping</code>, <code>@Transactional</code>, <code>@Value</code> and others change behaviour at runtime through proxies. If something "magically" happens, look for an annotation. A call from inside the same class (<code>this.save()</code>) skips the proxy, so the annotation does nothing.</li>
  <li><strong>Convention over configuration.</strong> Spring Boot auto-configures a data source, Jackson, a web server and more when the right library is on the classpath. Config in <code>application.yml</code> overrides the defaults.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. TypeScript → Java cheat-sheet</h3>
<table>
  <thead><tr><th>TypeScript</th><th>Java</th><th>Note</th></tr></thead>
  <tbody>
    <tr><td><code>const x = 5</code></td><td><code>final var x = 5;</code></td><td><code>var</code> is local inference (Java 10+). <code>final</code> = cannot reassign.</td></tr>
    <tr><td><code>number</code></td><td><code>int</code>, <code>long</code>, <code>double</code>, <code>BigDecimal</code></td><td>Use <code>BigDecimal</code> for money, never <code>double</code>.</td></tr>
    <tr><td><code>string</code></td><td><code>String</code></td><td>Compare with <code>.equals()</code>, not <code>==</code>.</td></tr>
    <tr><td><code>T | null</code></td><td><code>T</code> (any reference may be null), <code>Optional&lt;T&gt;</code> for returns</td><td>No null safety in the type system.</td></tr>
    <tr><td><code>string[]</code></td><td><code>List&lt;String&gt;</code></td><td>Arrays (<code>String[]</code>) exist but lists are the norm.</td></tr>
    <tr><td><code>Record&lt;string, number&gt;</code> / <code>Map</code></td><td><code>Map&lt;String, Integer&gt;</code></td><td><code>HashMap</code> by default.</td></tr>
    <tr><td><code>type User = { id: string; name: string }</code></td><td><code>record User(String id, String name) {}</code></td><td>Immutable, with equals/hashCode/toString built in.</td></tr>
    <tr><td><code>interface Repo { find(id: string): User }</code></td><td><code>interface Repo { User find(String id); }</code></td><td>Class must say <code>implements Repo</code>.</td></tr>
    <tr><td><code>'A' | 'B'</code> union</td><td><code>enum Status { A, B }</code> or <code>sealed interface</code></td><td>No literal union types.</td></tr>
    <tr><td><code>arr.filter(f).map(g)</code></td><td><code>list.stream().filter(f).map(g).toList()</code></td><td>Lazy; needs a terminal op.</td></tr>
    <tr><td><code>(x) =&gt; x * 2</code></td><td><code>x -&gt; x * 2</code></td><td>Lambdas target functional interfaces.</td></tr>
    <tr><td><code>async/await</code>, <code>Promise&lt;T&gt;</code></td><td><code>CompletableFuture&lt;T&gt;</code>, or plain blocking code on virtual threads</td><td>Blocking is normal in Java.</td></tr>
    <tr><td><code>try / catch (e)</code></td><td><code>try { } catch (IOException e) { } finally { }</code></td><td>Catch by type; checked exceptions must be handled.</td></tr>
    <tr><td><code>JSON.parse</code></td><td>Jackson <code>mapper.readValue(json, User.class)</code></td><td>Maps fields by name.</td></tr>
    <tr><td><code>import { x } from './x'</code></td><td><code>import com.acme.x.X;</code></td><td>Package = folder path. One public class per file.</td></tr>
    <tr><td>package.json + npm</td><td>pom.xml + Maven, or build.gradle + Gradle</td><td>Dependencies from Maven Central.</td></tr>
    <tr><td>Jest</td><td>JUnit 5 + Mockito + AssertJ</td><td>Tests in <code>src/test/java</code>.</td></tr>
    <tr><td>NestJS</td><td>Spring Boot</td><td>Nest's decorators and DI were inspired by Spring.</td></tr>
  </tbody>
</table>

<h3>2. Types, classes, interfaces</h3>
<ul>
  <li><strong>Primitives vs objects:</strong> <code>int</code>, <code>long</code>, <code>double</code>, <code>boolean</code> are primitives (never null, no methods). Their boxed forms (<code>Integer</code>, <code>Long</code>…) are objects and can be null. Unboxing a null <code>Integer</code> into <code>int</code> throws <code>NullPointerException</code>.</li>
  <li><strong>Access modifiers:</strong> <code>public</code>, <code>private</code>, <code>protected</code>, and "package-private" (no keyword: visible inside the same package only).</li>
  <li><strong>static</strong> belongs to the class, not an instance. <code>public static void main(String[] args)</code> is the entry point.</li>
  <li><strong>Interfaces</strong> can have <code>default</code> methods. A class can implement many interfaces but extend only one class.</li>
  <li><strong>Sealed interfaces + records</strong> (Java 17/21) are the closest thing to TS discriminated unions, with an exhaustive <code>switch</code>.</li>
</ul>
<pre><code class="language-java">sealed interface PaymentResult permits Approved, Declined {}
record Approved(String txId) implements PaymentResult {}
record Declined(String reason) implements PaymentResult {}

String describe(PaymentResult r) {
  return switch (r) {                          // compiler checks all cases are covered
    case Approved a -&gt; "ok " + a.txId();
    case Declined d -&gt; "declined: " + d.reason();
  };
}</code></pre>

<h3>3. Records and enums</h3>
<pre><code class="language-java">public record Money(BigDecimal amount, String currency) {
  public Money {                                // compact constructor = validation
    Objects.requireNonNull(amount, "amount");
    if (amount.signum() &lt; 0) throw new IllegalArgumentException("negative amount");
  }
  public Money plus(Money other) { return new Money(amount.add(other.amount), currency); }
}

public enum OrderStatus {
  PENDING("P"), PAID("D"), CANCELLED("C");
  private final String code;
  OrderStatus(String code) { this.code = code; }
  public String code() { return code; }
}
// OrderStatus.valueOf("PAID") works; valueOf("paid") throws IllegalArgumentException</code></pre>
<p>Records are shallowly immutable: a <code>List</code> field can still be changed by whoever holds it, so copy it with <code>List.copyOf(items)</code> in the constructor. Do not use records for JPA entities (JPA needs a no-arg constructor and mutable state), and they do not exist before Java 16.</p>

<h3>4. Generics</h3>
<ul>
  <li>Syntax is close to TS: <code>class Box&lt;T&gt;</code>, <code>&lt;T&gt; T first(List&lt;T&gt; xs)</code>, bounds like <code>&lt;T extends Comparable&lt;T&gt;&gt;</code>.</li>
  <li>No primitives: <code>List&lt;Integer&gt;</code>, not <code>List&lt;int&gt;</code>.</li>
  <li>Wildcards: <code>List&lt;? extends Number&gt;</code> = read-only producer, <code>List&lt;? super Integer&gt;</code> = consumer ("producer extends, consumer super").</li>
  <li>Type erasure: at runtime <code>List&lt;String&gt;</code> is just <code>List</code>. That is why Jackson needs a <code>TypeReference</code> to read a <code>List&lt;User&gt;</code>.</li>
</ul>

<h3>5. Null and Optional</h3>
<pre><code class="language-java">Optional&lt;User&gt; found = userRepository.findById(id);     // Spring Data returns Optional
User u = found.orElseThrow(() -&gt; new NotFoundException("user " + id));
String city = found.map(User::address).map(Address::city).orElse("unknown");

// Do: Optional as a return type.
// Don't: Optional fields, Optional parameters, or optional.get() without a check.</code></pre>
<p>Some codebases use <code>@Nullable</code> / <code>@NonNull</code> annotations. They are hints for tools, not enforced by the compiler like Kotlin's <code>?</code>.</p>

<h3>6. Collections</h3>
<table>
  <thead><tr><th>Need</th><th>Use</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Ordered list</td><td><code>ArrayList</code></td><td>Fast index access, cache-friendly. Default choice.</td></tr>
    <tr><td>Queue or deque</td><td><code>ArrayDeque</code></td><td>Faster than <code>LinkedList</code> at both ends.</td></tr>
    <tr><td>Insert in the middle a lot</td><td><code>LinkedList</code> (rarely)</td><td>O(1) insert only once you hold the node; finding it is O(n). Almost never worth it.</td></tr>
    <tr><td>Key → value</td><td><code>HashMap</code></td><td>O(1) average. No order.</td></tr>
    <tr><td>Keep insertion order</td><td><code>LinkedHashMap</code></td><td>Like a JS <code>Map</code>.</td></tr>
    <tr><td>Sorted keys</td><td><code>TreeMap</code></td><td>O(log n), ordered iteration.</td></tr>
    <tr><td>Unique items</td><td><code>HashSet</code></td><td>Depends on correct <code>equals</code>/<code>hashCode</code>.</td></tr>
    <tr><td>Shared between threads</td><td><code>ConcurrentHashMap</code></td><td>Plain <code>HashMap</code> is not thread-safe.</td></tr>
    <tr><td>Fixed constant data</td><td><code>List.of</code>, <code>Map.of</code>, <code>Set.of</code></td><td>Immutable; reject nulls; <code>add</code> throws.</td></tr>
  </tbody>
</table>

<h3>7. Streams and lambdas</h3>
<ul>
  <li>Pipeline = source (<code>list.stream()</code>) → intermediate ops (<code>filter</code>, <code>map</code>, <code>flatMap</code>, <code>sorted</code>) → terminal op (<code>toList()</code>, <code>collect</code>, <code>count</code>, <code>reduce</code>).</li>
  <li>Nothing runs until the terminal op. A stream can be consumed only once.</li>
  <li>Method references: <code>User::name</code> is <code>u -&gt; u.name()</code>.</li>
  <li><code>Collectors.groupingBy</code>, <code>toMap</code>, <code>summingInt</code> and <code>joining</code> cover most reporting code.</li>
  <li>Lambdas can only capture local variables that are never reassigned, and cannot throw checked exceptions, so file or network calls inside <code>map</code> need wrapping.</li>
</ul>

<h3>8. Exceptions</h3>
<table>
  <thead><tr><th></th><th>Checked</th><th>Unchecked</th></tr></thead>
  <tbody>
    <tr><td>Extends</td><td><code>Exception</code></td><td><code>RuntimeException</code></td></tr>
    <tr><td>Examples</td><td><code>IOException</code>, <code>InterruptedException</code></td><td><code>NullPointerException</code>, <code>IllegalArgumentException</code></td></tr>
    <tr><td>Compiler</td><td>Must catch or declare with <code>throws</code></td><td>No requirement</td></tr>
    <tr><td>Spring style</td><td>Usually wrapped into a runtime exception</td><td>Preferred; mapped to HTTP status by <code>@ControllerAdvice</code></td></tr>
  </tbody>
</table>
<p>Use <strong>try-with-resources</strong> for anything that must be closed: <code>try (var in = Files.newInputStream(p)) { ... }</code>. When you wrap an exception, pass the cause (<code>throw new PaymentException("charge failed", e);</code>), or the stack trace loses the real reason. If you catch <code>InterruptedException</code>, restore the flag with <code>Thread.currentThread().interrupt()</code>.</p>

<h3>9. equals, hashCode, immutability</h3>
<ul>
  <li><code>==</code> on objects compares references. <code>"a" == "a"</code> may be true by accident (string interning), and <code>Integer</code> 127 == 127 is true while 128 == 128 is false (small-value cache).</li>
  <li>If two objects are <code>equals</code>, they must have the same <code>hashCode</code>. Break this and <code>HashMap</code> / <code>HashSet</code> lose your objects.</li>
  <li>Records generate both correctly. For JPA entities, follow the codebase's existing pattern (the ID is null before save).</li>
  <li>Do not use mutable objects as map keys and then change them.</li>
  <li>Immutability tools: <code>final</code> fields, records, <code>List.copyOf</code>, <code>Collections.unmodifiableList</code> (a read-only view, not a copy).</li>
</ul>

<h3>10. Concurrency basics</h3>
<pre><code class="language-java">// Thread pool: reuse a fixed number of threads
ExecutorService pool = Executors.newFixedThreadPool(8);
Future&lt;Report&gt; f = pool.submit(() -&gt; buildReport(id));
Report r = f.get(5, TimeUnit.SECONDS);            // blocks; throws TimeoutException

// CompletableFuture: closest to Promise
CompletableFuture&lt;User&gt; userF = CompletableFuture.supplyAsync(() -&gt; users.get(id), pool);
CompletableFuture&lt;List&lt;Order&gt;&gt; ordersF = CompletableFuture.supplyAsync(() -&gt; orders.forUser(id), pool);
Profile p = userF.thenCombine(ordersF, Profile::new)   // like Promise.all for two
                 .orTimeout(3, TimeUnit.SECONDS)
                 .join();

// Java 21 virtual threads: one cheap thread per task, plain blocking code
try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
  List&lt;Future&lt;String&gt;&gt; results = ids.stream()
      .map(i -&gt; exec.submit(() -&gt; fetchName(i)))
      .toList();
  for (var res : results) System.out.println(res.get());
}   // close() waits for all tasks</code></pre>
<ul>
  <li>Java threads run truly in parallel (unlike the JS event loop), so shared mutable state needs <code>synchronized</code>, atomics (<code>AtomicInteger</code>) or concurrent collections.</li>
  <li>Spring Boot 3.2+ can serve requests on virtual threads with <code>spring.threads.virtual.enabled=true</code>.</li>
  <li>Always shut down executors you create. Leaked pools keep the JVM alive.</li>
</ul>

<h3>11. Build tools and commands</h3>
<table>
  <thead><tr><th>Task</th><th>Maven</th><th>Gradle</th></tr></thead>
  <tbody>
    <tr><td>Build file</td><td><code>pom.xml</code></td><td><code>build.gradle</code> or <code>build.gradle.kts</code></td></tr>
    <tr><td>Compile + test</td><td><code>./mvnw verify</code></td><td><code>./gradlew build</code></td></tr>
    <tr><td>One test</td><td><code>./mvnw test -Dtest=OrderServiceTest</code></td><td><code>./gradlew test --tests OrderServiceTest</code></td></tr>
    <tr><td>Run the app</td><td><code>./mvnw spring-boot:run</code></td><td><code>./gradlew bootRun</code></td></tr>
    <tr><td>Dependency tree</td><td><code>./mvnw dependency:tree</code></td><td><code>./gradlew dependencies</code></td></tr>
    <tr><td>Output jar</td><td><code>target/*.jar</code></td><td><code>build/libs/*.jar</code></td></tr>
  </tbody>
</table>
<p>Always use the wrapper (<code>mvnw</code> / <code>gradlew</code>) to get the project's exact tool version. Set <code>JAVA_HOME</code> to the JDK the build file asks for ("Unsupported class file major version 65" means Java 21 bytecode on an older JVM). Many enterprises use a private Maven mirror (Nexus or Artifactory) configured in <code>~/.m2/settings.xml</code>; ask for it on day one. The fat jar runs with <code>java -jar app.jar</code> and is easy to containerise (see <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a>).</p>

<h3>12. Spring Boot essentials</h3>
<ul>
  <li><strong>Stereotypes:</strong> <code>@RestController</code>, <code>@Service</code>, <code>@Repository</code>, <code>@Component</code>, <code>@Configuration</code> (with <code>@Bean</code> methods that build objects such as clients).</li>
  <li><strong>Injection:</strong> prefer constructor injection with <code>final</code> fields. A single constructor needs no <code>@Autowired</code>. Field injection (<code>@Autowired private Foo foo;</code>) is common in older code and harder to test.</li>
  <li><strong>Web:</strong> <code>@GetMapping("/orders/{id}")</code>, <code>@PathVariable</code>, <code>@RequestParam</code>, <code>@RequestBody</code>, <code>ResponseEntity</code> for status and headers, <code>@Valid</code> with Bean Validation (<code>@NotBlank</code>, <code>@Positive</code>).</li>
  <li><strong>Errors:</strong> a <code>@RestControllerAdvice</code> class with <code>@ExceptionHandler</code> methods maps exceptions to HTTP responses. Look here first when a status code is surprising.</li>
  <li><strong>Config:</strong> <code>application.yml</code>, profiles via <code>SPRING_PROFILES_ACTIVE=prod</code>, env var overrides (<code>PAYMENT_BASE_URL</code> overrides <code>payment.base-url</code>), typed config with <code>@ConfigurationProperties</code>, single values with <code>@Value("\${payment.base-url}")</code>.</li>
  <li><strong>Actuator:</strong> <code>/actuator/health</code> and <code>/actuator/metrics</code> show what is actually running.</li>
</ul>
<pre><code class="language-yaml"># application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
    username: orders
    password: \${DB_PASSWORD}          # from the environment, never committed
  jpa:
    hibernate:
      ddl-auto: validate              # migrations own the schema; never "update" in prod
payment:
  base-url: https://payments.internal.acme.com
  timeout: 3s
logging:
  level:
    com.acme.orders: DEBUG</code></pre>

<h3>13. Spring Security basics</h3>
<ul>
  <li>Security is a chain of servlet filters that run <em>before</em> your controller. A 401 or 403 usually comes from here, not from your code.</li>
  <li>It is configured in a <code>SecurityFilterChain</code> bean: which paths are public, which need authentication, and which roles.</li>
  <li>Common setups: OAuth2 resource server validating JWTs (<code>spring.security.oauth2.resourceserver.jwt.issuer-uri</code>), session login in older apps, or API keys via a custom filter.</li>
  <li>Method-level checks: <code>@PreAuthorize("hasRole('ADMIN')")</code>. Current user in a controller: <code>@AuthenticationPrincipal Jwt jwt</code>.</li>
</ul>

<h3>14. JPA and Hibernate</h3>
<pre><code class="language-java">@Entity
@Table(name = "orders")
public class Order {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;
  private String customerId;
  @Enumerated(EnumType.STRING) private OrderStatus status;   // store names, not ordinals
  @OneToMany(mappedBy = "order", fetch = FetchType.LAZY) private List&lt;OrderLine&gt; lines;
  protected Order() {}                                        // JPA needs a no-arg constructor
  // getters/setters (or Lombok @Getter @Setter)
}

public interface OrderRepository extends JpaRepository&lt;Order, Long&gt; {
  List&lt;Order&gt; findByCustomerIdAndStatus(String customerId, OrderStatus status); // derived query
  @Query("select o from Order o join fetch o.lines where o.id = :id")
  Optional&lt;Order&gt; findWithLines(@Param("id") Long id);                            // avoids N+1
}</code></pre>
<ul>
  <li>Spring Data generates the implementation from the method name. You write only the interface.</li>
  <li><strong>N+1 queries:</strong> loading 100 orders and then touching <code>order.getLines()</code> in a loop fires 101 queries. Fix with <code>join fetch</code> or <code>@EntityGraph</code>.</li>
  <li><strong>LazyInitializationException:</strong> a lazy collection read after the transaction closed (often during JSON serialisation). Map entities to DTO records inside the service.</li>
  <li><code>@Transactional</code> on service methods: changes to loaded entities are saved at commit ("dirty checking"), even without calling <code>save</code>.</li>
  <li>Lombok (<code>@Data</code>, <code>@Getter</code>, <code>@Builder</code>, <code>@RequiredArgsConstructor</code>) generates code at compile time. If code calls methods you cannot find, look for Lombok annotations.</li>
</ul>

<h3>15. Calling REST APIs and JSON</h3>
<ul>
  <li><code>java.net.http.HttpClient</code> (Java 11+): built in, sync and async, HTTP/2.</li>
  <li>Spring <code>RestClient</code> (Spring 6.1+): fluent, uses Spring's Jackson config. <code>RestTemplate</code> in older code, <code>WebClient</code> in reactive code.</li>
  <li>Always set a connect timeout and a request timeout. Defaults can wait a very long time.</li>
  <li>Jackson: <code>ObjectMapper</code> is thread-safe, so create one and reuse it (Spring provides one as a bean). <code>@JsonProperty("first_name")</code> for renamed fields, <code>@JsonIgnoreProperties(ignoreUnknown = true)</code> so new fields from the other side do not break you, <code>JavaTimeModule</code> for <code>Instant</code> / <code>LocalDate</code>.</li>
</ul>
<p>REST design rules are the same as in <a href="#/topic/api-rest">REST APIs</a>; only the syntax changes.</p>

<h3>16. Testing with JUnit 5 and Mockito</h3>
<ul>
  <li><strong>Unit test:</strong> JUnit 5 + Mockito, no Spring context. <code>@ExtendWith(MockitoExtension.class)</code>, <code>@Mock</code> for dependencies, <code>@InjectMocks</code> for the class under test, <code>when(...).thenReturn(...)</code>, then <code>verify(mock).method(...)</code>.</li>
  <li><strong>Slice test:</strong> <code>@WebMvcTest</code> with <code>MockMvc</code> for the HTTP layer; <code>@DataJpaTest</code> for repositories.</li>
  <li><strong>Integration test:</strong> <code>@SpringBootTest</code> plus Testcontainers for a real database. Slower; keep a few.</li>
  <li>AssertJ (<code>assertThat(x).isEqualTo(y)</code>) reads better than plain assertions and is usually already on the classpath.</li>
  <li>See <a href="#/topic/test-api">API Testing</a> for what to test at each layer.</li>
</ul>

<h3>17. Reading stack traces and logs</h3>
<pre><code class="language-text">org.springframework.web.client.HttpServerErrorException$InternalServerError: 500 Internal Server Error
    at org.springframework.web.client.StatusHandler.lambda$fromStatusCode$0(StatusHandler.java:52)
    at org.springframework.web.client.DefaultRestClient$DefaultResponseSpec.toEntity(DefaultRestClient.java:719)
    at com.acme.orders.client.PaymentClient.charge(PaymentClient.java:41)        ← first frame in THEIR code
    at com.acme.orders.service.OrderService.create(OrderService.java:58)
    at com.acme.orders.api.OrderController.create(OrderController.java:33)
    ... 87 common frames omitted
Caused by: java.net.SocketTimeoutException: Read timed out                         ← the root cause</code></pre>
<ol>
  <li>Read the first line: exception class and message.</li>
  <li>Skip framework frames (<code>org.springframework</code>, <code>org.hibernate</code>, <code>jdk.internal</code>). The first frame in the customer's package (<code>com.acme</code>) is where to look.</li>
  <li>Scroll to the <strong>last</strong> <code>Caused by:</code>. That is usually the real reason.</li>
  <li>Match with logs by timestamp and request or trace ID (often printed from the MDC as <code>[traceId=...]</code>).</li>
  <li>Logging is usually SLF4J + Logback: <code>log.info("charged order {}", id)</code>. Use <code>{}</code> placeholders, and pass the exception last to keep the stack trace: <code>log.error("charge failed for {}", id, e)</code>.</li>
</ol>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — A small Spring Boot REST endpoint (with errors and a test)</h3>
<p>Scenario: the customer wants an endpoint that your AI service can call to list a customer's open orders.</p>
<pre><code class="language-java">// api/dto/OrderSummary.java
public record OrderSummary(Long id, String status, BigDecimal total, Instant createdAt) {}

// api/OrderQueryController.java
@RestController
@RequestMapping("/api/customers/{customerId}/orders")
public class OrderQueryController {
  private final OrderQueryService service;

  public OrderQueryController(OrderQueryService service) {   // constructor injection
    this.service = service;
  }

  @GetMapping
  public List&lt;OrderSummary&gt; openOrders(@PathVariable String customerId,
                                       @RequestParam(defaultValue = "20") int limit) {
    return service.openOrders(customerId, Math.min(limit, 100));
  }
}

// service/OrderQueryService.java
@Service
public class OrderQueryService {
  private final OrderRepository repo;
  public OrderQueryService(OrderRepository repo) { this.repo = repo; }

  @Transactional(readOnly = true)
  public List&lt;OrderSummary&gt; openOrders(String customerId, int limit) {
    if (customerId == null || customerId.isBlank()) {
      throw new IllegalArgumentException("customerId is required");
    }
    return repo.findByCustomerIdAndStatus(customerId, OrderStatus.PENDING)
        .stream()
        .limit(limit)                                // fine for small sets; use Pageable for large ones
        .map(o -&gt; new OrderSummary(o.getId(), o.getStatus().name(), o.getTotal(), o.getCreatedAt()))
        .toList();                                   // map to DTOs inside the transaction
  }
}

// api/ApiExceptionHandler.java
@RestControllerAdvice
public class ApiExceptionHandler {
  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity&lt;Map&lt;String, String&gt;&gt; badRequest(IllegalArgumentException e) {
    return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
  }
}</code></pre>
<pre><code class="language-java">// src/test/java/.../OrderQueryControllerTest.java
@WebMvcTest(OrderQueryController.class)
class OrderQueryControllerTest {
  @Autowired MockMvc mvc;
  @MockitoBean OrderQueryService service;          // @MockBean on Spring Boot before 3.4

  @Test
  void returnsOpenOrders() throws Exception {
    when(service.openOrders("c1", 20)).thenReturn(List.of(
        new OrderSummary(7L, "PENDING", new BigDecimal("49.90"), Instant.parse("2026-11-01T10:00:00Z"))));

    mvc.perform(get("/api/customers/c1/orders"))
       .andExpect(status().isOk())
       .andExpect(jsonPath("$[0].id").value(7))
       .andExpect(jsonPath("$[0].status").value("PENDING"));

    verify(service).openOrders("c1", 20);
  }
}</code></pre>
<p>Notes: the controller only handles HTTP. The service owns the transaction and returns DTO records, so lazy loading cannot fail during JSON serialisation. If the codebase uses Lombok or a different error format, match theirs instead of introducing mine.</p>

<h3>Example 2 — A stream pipeline over records</h3>
<p>Scenario: summarise support tickets per category for a weekly report, the kind of glue code an FDE writes to prepare data for an AI feature.</p>
<pre><code class="language-java">public record Ticket(String id, String category, Priority priority, Duration timeToResolve, boolean escalated) {}
public enum Priority { LOW, MEDIUM, HIGH }
public record CategoryStats(String category, long count, double avgHours, long escalated) {}

public static List&lt;CategoryStats&gt; summarise(List&lt;Ticket&gt; tickets) {
  Map&lt;String, List&lt;Ticket&gt;&gt; byCategory = tickets.stream()
      .filter(t -&gt; t.priority() != Priority.LOW)                // drop low-priority noise
      .collect(Collectors.groupingBy(Ticket::category));

  return byCategory.entrySet().stream()
      .map(e -&gt; {
        List&lt;Ticket&gt; ts = e.getValue();
        double avgHours = ts.stream()
            .mapToLong(t -&gt; t.timeToResolve().toMinutes())
            .average().orElse(0) / 60.0;
        long escalated = ts.stream().filter(Ticket::escalated).count();
        return new CategoryStats(e.getKey(), ts.size(), avgHours, escalated);
      })
      .sorted(Comparator.comparingLong(CategoryStats::count).reversed())
      .toList();
}</code></pre>
<ul>
  <li>In TypeScript this is <code>Object.groupBy</code> + <code>Object.entries(...).map(...).sort(...)</code>. The shape is the same.</li>
  <li><code>groupingBy</code> returns a <code>HashMap</code>, so the order is random; that is why we sort at the end.</li>
  <li><code>mapToLong(...).average()</code> returns an <code>OptionalDouble</code> because the list could be empty.</li>
  <li><code>.toList()</code> (Java 16+) returns an unmodifiable list. On Java 8/11 use <code>.collect(Collectors.toList())</code>.</li>
</ul>

<h3>Example 3 — A REST client with timeouts, retries and Jackson</h3>
<p>Scenario: the customer's Java service needs to call your AI API, and you write the client inside their codebase. It is the same idea as a WorkManager outbox: retry only what is safe to retry, back off, and stop.</p>
<pre><code class="language-java">@JsonIgnoreProperties(ignoreUnknown = true)
public record ClassifyResponse(String label, double confidence) {}
public record ClassifyRequest(String text) {}

public class ClassifierClient {
  private static final Logger log = LoggerFactory.getLogger(ClassifierClient.class);
  private static final Set&lt;Integer&gt; RETRYABLE = Set.of(429, 502, 503, 504);

  private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
  private final ObjectMapper mapper;
  private final URI endpoint;
  private final String apiKey;
  private final int maxAttempts;

  public ClassifierClient(ObjectMapper mapper, URI endpoint, String apiKey, int maxAttempts) {
    this.mapper = mapper;
    this.endpoint = endpoint;
    this.apiKey = apiKey;
    this.maxAttempts = maxAttempts;
  }

  public ClassifyResponse classify(String text, String idempotencyKey) {
    HttpRequest req = HttpRequest.newBuilder(endpoint)
        .timeout(Duration.ofSeconds(10))
        .header("Content-Type", "application/json")
        .header("Authorization", "Bearer " + apiKey)
        .header("Idempotency-Key", idempotencyKey)          // server can de-duplicate retries
        .POST(HttpRequest.BodyPublishers.ofString(toJson(new ClassifyRequest(text))))
        .build();

    for (int attempt = 1; ; attempt++) {
      try {
        HttpResponse&lt;String&gt; res = http.send(req, HttpResponse.BodyHandlers.ofString());
        int code = res.statusCode();
        if (code &gt;= 200 &amp;&amp; code &lt; 300) {
          return mapper.readValue(res.body(), ClassifyResponse.class);
        }
        if (!RETRYABLE.contains(code) || attempt &gt;= maxAttempts) {
          throw new ClassifierException("classify failed with HTTP " + code);
        }
        log.warn("classify got {} (attempt {}/{}), retrying", code, attempt, maxAttempts);
      } catch (HttpTimeoutException | ConnectException e) {
        if (attempt &gt;= maxAttempts) throw new ClassifierException("classify timed out", e);
        log.warn("classify network error (attempt {}/{}): {}", attempt, maxAttempts, e.toString());
      } catch (IOException e) {
        throw new ClassifierException("classify I/O error", e);
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();                   // restore the flag, then stop
        throw new ClassifierException("interrupted", e);
      }
      sleepWithJitter(attempt);
    }
  }

  private String toJson(Object o) {
    try { return mapper.writeValueAsString(o); }
    catch (JsonProcessingException e) { throw new IllegalStateException("could not serialise", e); }
  }

  private static void sleepWithJitter(int attempt) {
    long base = (long) (200 * Math.pow(2, attempt - 1));    // 200, 400, 800 ms...
    long jitter = ThreadLocalRandom.current().nextLong(base / 2 + 1);
    try {
      Thread.sleep(Math.min(base + jitter, 5_000));
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new ClassifierException("interrupted during backoff", e);
    }
  }
}

public class ClassifierException extends RuntimeException {
  public ClassifierException(String msg) { super(msg); }
  public ClassifierException(String msg, Throwable cause) { super(msg, cause); }
}</code></pre>
<ul>
  <li>Retry only on 429, gateway 5xx errors and network timeouts. Never on 400 or 401: they will fail again.</li>
  <li>Exponential backoff with jitter, a cap on the delay and a cap on attempts. Honour a <code>Retry-After</code> header if the server sends one.</li>
  <li>The idempotency key makes a POST safe to retry.</li>
  <li>In a Spring app, build this as a <code>@Bean</code> in a <code>@Configuration</code> class, read the URL and key from <code>application.yml</code> / the environment, and inject Spring's <code>ObjectMapper</code>. If Spring Retry or Resilience4j is already in the project, use it instead.</li>
  <li>Unit-test the caller with Mockito: <code>when(classifier.classify(anyString(), anyString())).thenReturn(new ClassifyResponse("billing", 0.41))</code>, then assert the low-confidence case goes to human review.</li>
  <li>How the change then reaches their environments is covered in <a href="#/topic/fde-deployment-playbook">Deployment Playbook</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Unboxing a null</h3>
<p><code>int count = map.get("x");</code> throws <code>NullPointerException</code> if the key is missing. Use <code>map.getOrDefault("x", 0)</code>.</p>

<h3>2. Immutable collections that throw at runtime</h3>
<p><code>List.of(...)</code>, <code>Stream.toList()</code> and <code>Collections.unmodifiableList</code> compile fine with <code>add</code>, then throw <code>UnsupportedOperationException</code>. <code>Arrays.asList</code> is fixed-size. <code>List.of</code> and <code>Map.of</code> also reject nulls.</p>

<h3>3. Changing a list while looping over it</h3>
<p>Removing from an <code>ArrayList</code> inside a for-each loop throws <code>ConcurrentModificationException</code>. Use <code>list.removeIf(...)</code> or an iterator.</p>

<h3>4. Money in double</h3>
<p><code>0.1 + 0.2 != 0.3</code> in Java too. Use <code>BigDecimal</code> created from a string (<code>new BigDecimal("0.10")</code>), and compare with <code>compareTo</code>, because <code>new BigDecimal("2.0").equals(new BigDecimal("2.00"))</code> is false.</p>

<h3>5. Dates and time zones</h3>
<p>Avoid <code>java.util.Date</code> and <code>SimpleDateFormat</code> (mutable, not thread-safe). Use <code>Instant</code> for timestamps and <code>LocalDate</code> for calendar dates. Register Jackson's <code>JavaTimeModule</code>, or dates serialise as arrays.</p>

<h3>6. Dependency conflicts</h3>
<p><code>NoSuchMethodError</code> or <code>ClassNotFoundException</code> at runtime usually means two versions of one library on the classpath. Run the dependency tree and let the Spring Boot BOM manage versions instead of pinning your own.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>7. Comparing strings with ==</h3>
<p><code>if (status == "PAID")</code> may pass in a test and fail in production. Use <code>"PAID".equals(status)</code> (null-safe) or an enum.</p>

<h3>8. Swallowing exceptions</h3>
<p><code>catch (Exception e) { }</code> or <code>e.printStackTrace()</code> hides failures from logs and monitoring. Log with the exception as the last argument, or rethrow wrapped with the cause.</p>

<h3>9. Calling new on a Spring bean</h3>
<p><code>new OrderService()</code> gives you an object Spring did not create: no injected dependencies (they are null), no transactions, no proxies. Inject it instead.</p>

<h3>10. Self-invocation skips @Transactional</h3>
<p>A method calling another <code>@Transactional</code> method in the same class runs without a new transaction, because the call does not go through the proxy. Move the method to another bean, or put the annotation on the outer method.</p>

<h3>11. Returning JPA entities from controllers</h3>
<p>Causes <code>LazyInitializationException</code>, endless JSON recursion on two-way relationships, and leaks internal columns. Map to DTO records.</p>

<h3>12. N+1 queries</h3>
<p>Looks fine with 5 rows in dev and takes 10 seconds with 5,000 in production. Turn on SQL logging locally and count queries per request.</p>

<h3>13. ddl-auto: update in production</h3>
<p>Hibernate changing the schema at startup is fine for a demo and dangerous on a customer database. Migrations (Flyway or Liquibase) should own the schema.</p>

<h3>14. Blocking a shared pool</h3>
<p>Running slow HTTP calls on the common <code>ForkJoinPool</code> (the default for <code>supplyAsync</code> and parallel streams) starves the rest of the app. Pass your own executor or use virtual threads. Do not use <code>parallelStream()</code> for I/O.</p>

<h3>15. HTTP calls with no timeout</h3>
<p>One slow dependency fills every request thread and the whole service hangs. Set connect and read timeouts on every client.</p>

<h3>16. Secrets in application.yml</h3>
<p>Committed passwords and API keys. Use <code>\${ENV_VAR}</code> placeholders and the customer's secret manager, and never log the <code>Authorization</code> header.</p>

<h3>17. Fighting the codebase's style</h3>
<p>Introducing records where they use Lombok, or <code>WebClient</code> where they use <code>RestTemplate</code>, makes your PR harder to review. As a visitor, match the house style unless there is a real reason not to.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. You're dropped into a customer's Java codebase you've never seen. What do you do on the first day?</div>
  <div class="qa-answer">
    <p>I read the build file for the Java and Spring Boot versions and the main libraries. I get the project building and the tests passing locally, which usually means getting access to their Maven mirror and some secrets. Then I read <code>application.yml</code> to see which systems the service talks to, find the controllers, and trace one real request from the controller through the service to the repository, with the debugger or logs. I also find the error handler and the security config. Only then do I make a small change, with a test copied from an existing one, as a small PR their team reviews. Java isn't my main language, so I lean on the IDE and on their engineers, and I match their conventions.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. What are the biggest differences between Java and TypeScript for someone coming from TS?</div>
  <div class="qa-answer">
    <p>Java's types are nominal, so a class must declare <code>implements</code>; in TS a matching shape is enough. Java has no union or literal types, so you use enums or sealed interfaces. There is no <code>undefined</code>, and any reference can be null without the type saying so. Exceptions can be checked, which the compiler enforces. Concurrency is real multi-threading, not an event loop, so shared state needs care. And a framework like Spring does dependency injection and much behaviour through annotations, which feels like NestJS.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. Checked vs unchecked exceptions: what's the difference and what do you use?</div>
  <div class="qa-answer">
    <p>Checked exceptions extend <code>Exception</code> and must be caught or declared with <code>throws</code>, for example <code>IOException</code>. Unchecked ones extend <code>RuntimeException</code> and need neither, for example <code>IllegalArgumentException</code>. In Spring code I mostly throw unchecked, domain-specific exceptions and map them to HTTP responses in a <code>@RestControllerAdvice</code>. When I catch a checked exception at a boundary, I wrap it and keep the cause so the stack trace shows the real reason. I never catch and ignore.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. Why must equals and hashCode be overridden together?</div>
  <div class="qa-answer">
    <p>Hash-based collections find an object by its <code>hashCode</code> bucket first, then by <code>equals</code>. If two objects are equal but have different hash codes, a <code>HashSet</code> can hold both, and a <code>HashMap.get</code> can miss the key. The contract is: equal objects must have equal hash codes. Records generate both from their fields, which is one reason I use them for value objects. I also avoid mutable fields in keys, because changing them after insertion makes the entry unreachable.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. How should you handle null in modern Java?</div>
  <div class="qa-answer">
    <p>Validate at boundaries with <code>Objects.requireNonNull</code> or Bean Validation on request objects. Return <code>Optional</code> from methods that may not find something, such as repository lookups, and handle it with <code>orElseThrow</code> or <code>map</code>. Don't use <code>Optional</code> for fields or parameters. Prefer empty collections over null collections. Coming from Kotlin and TypeScript with strict null checks, I treat every external value in Java as possibly null until I've checked it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Explain how dependency injection works in Spring Boot.</div>
  <div class="qa-answer">
    <p>At startup Spring scans packages for annotated classes (<code>@Service</code>, <code>@Repository</code>, <code>@RestController</code>, <code>@Component</code>) and <code>@Bean</code> methods in <code>@Configuration</code> classes. It creates one instance of each by default (singleton scope) and passes them into constructors that need them. I prefer constructor injection with final fields, because the dependencies are explicit and the class is easy to unit-test with mocks. The catch is that Spring adds behaviour such as transactions through proxies, so calling <code>new</code> yourself, or calling an annotated method from inside the same class, bypasses it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. A Spring endpoint returns 500 in the customer's staging environment. How do you debug it?</div>
  <div class="qa-answer">
    <p>Get the request or trace ID, find the log lines, and read the stack trace: the top line for the exception, the first frame in their package for where it failed, and the last <code>Caused by</code> for why. Check if it is a dependency (timeout, connection refused), data (null, constraint violation), or config (wrong profile, missing env var). I check <code>/actuator/health</code> and the active profile. Then I reproduce it locally or with a test, fix it, and add the test so it cannot come back. If the status code is surprising, I check the <code>@RestControllerAdvice</code>; if it is 401 or 403, I check the security filter chain first.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. What is the N+1 problem in JPA and how do you fix it?</div>
  <div class="qa-answer">
    <p>You load N parent entities with one query, then touch a lazy relationship on each one, which triggers one more query per parent: N+1 in total. It is invisible with small dev data and slow in production. I find it by turning on SQL logging or a query counter in tests. Fixes: a <code>join fetch</code> query, an <code>@EntityGraph</code>, batch fetching, or a DTO projection that selects only the columns needed.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. CompletableFuture vs virtual threads: when do you use which?</div>
  <div class="qa-answer">
    <p><code>CompletableFuture</code> is like a Promise: good for running a few independent calls in parallel and combining them (<code>thenCombine</code>, <code>allOf</code>), with explicit timeouts. Always pass your own executor, not the common pool, for I/O. Virtual threads (Java 21) let you write plain blocking code with one cheap thread per task, so a service doing lots of I/O scales without callback chains. If the customer is on Java 21 and Spring Boot 3.2+, I'd start with virtual threads for simplicity; on older versions, a bounded thread pool plus <code>CompletableFuture</code>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How would you write a Java client for an external API that is sometimes flaky?</div>
  <div class="qa-answer">
    <p>Use <code>HttpClient</code> or the project's existing client, with a connect timeout and a request timeout. Retry only on network errors, 429 and 502/503/504, never on 4xx validation or auth errors. Use exponential backoff with jitter, a maximum delay and a maximum number of attempts, and respect <code>Retry-After</code>. Send an idempotency key on POSTs so retries cannot create duplicates. Log each retry with the attempt number but never the auth header. If Resilience4j or Spring Retry is already in the project, I use it, and I'd add a circuit breaker for a dependency that can be down for minutes. I built the same pattern in Kotlin for an Android outbox with WorkManager, so the design is familiar; only the Java API is new.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How do you test a Spring service and a controller?</div>
  <div class="qa-answer">
    <p>For a service, a plain JUnit 5 test with Mockito: mock the repository and clients, call the method, assert the result with AssertJ, and <code>verify</code> important interactions. No Spring context, so it is fast. For a controller, <code>@WebMvcTest</code> with <code>MockMvc</code>: send a request, check status and JSON with <code>jsonPath</code>, with the service mocked. For repositories, <code>@DataJpaTest</code>. For a few full flows, <code>@SpringBootTest</code> with Testcontainers for a real database. I copy the structure of the tests already in the repo.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. Be honest: how strong is your Java?</div>
  <div class="qa-answer">
    <p>It's not my main language. My depth is TypeScript, React and React Native. I've written Kotlin on the JVM for Android native modules: a face-recognition module using OpenCV, and a WorkManager-based outbox with retries. So the JVM, Gradle, classes, interfaces, generics and threading concepts are familiar. In Java I can read a Spring Boot service, trace a request, run and write tests, and make small, reviewed changes. For deeper choices, like JPA tuning or thread-pool sizing, I'd pair with the customer's engineers and verify with tests and metrics rather than guess.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Is honest about Java depth and shows a clear method for working in unfamiliar code.</li>
    <li>Traces a request controller → service → repository and knows where config, security and error handling live.</li>
    <li>Knows the classic traps: <code>==</code> vs <code>equals</code>, null unboxing, immutable collections, self-invocation, N+1.</li>
    <li>Writes external calls with timeouts, safe retries and idempotency.</li>
    <li>Adds a test with every change and matches the codebase's existing style.</li>
  </ul>
</div>
` },

  ]
});
