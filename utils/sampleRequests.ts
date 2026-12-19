/** Ready-to-run requests that list a Mock API's records, one per language. */

export interface SampleLanguage {
  id: string;
  /** The tab's name. */
  label: string;
  /** The highlight.js language that colours it. */
  highlight: string;
  /** Whether it runs in a browser, which sends the page's domain. */
  browser: boolean;
  code(url: string, apiKey: string): string;
}

export const SAMPLE_LANGUAGES: SampleLanguage[] = [
  {
    id: "javascript",
    label: "JavaScript",
    highlight: "javascript",
    browser: true,
    code: (url, key) => `fetch("${url}", {
  headers: { "x-api-key": "${key}" },
})
  .then((res) => res.json())
  .then(({ data, message }) => console.log(data ?? message));`,
  },
  {
    id: "curl",
    label: "cURL",
    highlight: "bash",
    browser: false,
    code: (url, key) => `curl "${url}" \\
  -H "x-api-key: ${key}"`,
  },
  {
    id: "python",
    label: "Python",
    highlight: "python",
    browser: false,
    code: (url, key) => `import requests

res = requests.get(
    "${url}",
    headers={"x-api-key": "${key}"},
)
body = res.json()
print(body.get("data", body.get("message")))`,
  },
  {
    id: "java",
    label: "Java",
    highlight: "java",
    browser: false,
    code: (url, key) => `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create("${url}"))
            .header("x-api-key", "${key}")
            .build();
        HttpResponse<String> response = HttpClient.newHttpClient()
            .send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(response.body());
    }
}`,
  },
  {
    id: "go",
    label: "Go",
    highlight: "go",
    browser: false,
    code: (url, key) => `package main

import (
	"fmt"
	"io"
	"net/http"
)

func main() {
	req, err := http.NewRequest("GET", "${url}", nil)
	if err != nil {
		panic(err)
	}
	req.Header.Set("x-api-key", "${key}")
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		panic(err)
	}
	defer res.Body.Close()
	body, _ := io.ReadAll(res.Body)
	fmt.Println(string(body))
}`,
  },
  {
    id: "php",
    label: "PHP",
    highlight: "php",
    browser: false,
    code: (url, key) => `<?php
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_HTTPHEADER => ["x-api-key: ${key}"],
    CURLOPT_RETURNTRANSFER => true,
]);
$body = curl_exec($ch);
curl_close($ch);
echo $body;`,
  },
  {
    id: "ruby",
    label: "Ruby",
    highlight: "ruby",
    browser: false,
    code: (url, key) => `require "net/http"

uri = URI("${url}")
req = Net::HTTP::Get.new(uri)
req["x-api-key"] = "${key}"
res = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https") do |http|
  http.request(req)
end
puts res.body`,
  },
  {
    id: "csharp",
    label: "C#",
    highlight: "csharp",
    browser: false,
    code: (url, key) => `using var client = new HttpClient();
client.DefaultRequestHeaders.Add("x-api-key", "${key}");
var body = await client.GetStringAsync("${url}");
Console.WriteLine(body);`,
  },
];

export interface SampleQuery {
  id: string;
  /** The chooser's name. */
  label: string;
  /** Added to the Mock API's URL, such as "?_page=1&_limit=10". */
  query: string;
  description: string;
}

type Column = { key: string; type: string };

/** The column a filter example uses: a boolean if there is one, because
 * "true" is likely to match some records. Values must match exactly. */
const filterExample = (columns: Column[]) => {
  const column = columns.find((c) => c.type === "boolean") ?? columns[0];
  if (!column) return null;
  const value =
    column.type === "boolean" ? "true" : column.type === "number" ? "1" : "example";
  return { column, value };
};

/** Ways to list records: all of them, one page, or only some. */
export const sampleQueries = (columns: Column[]): SampleQuery[] => {
  const queries: SampleQuery[] = [
    {
      id: "all",
      label: "All records",
      query: "",
      description: "Every record, oldest first.",
    },
    {
      id: "page",
      label: "One page",
      query: "?_page=1&_limit=10",
      description:
        "The first 10 records. Raise _page for the next 10. Send _page and _limit together.",
    },
  ];
  const example = filterExample(columns);
  if (example) {
    const { column, value } = example;
    queries.push({
      id: "filter",
      label: "Filtered",
      query: `?${encodeURIComponent(column.key)}=${encodeURIComponent(value)}`,
      description:
        `Only records whose ${column.key} is exactly ${value}` +
        (column.type === "string" ? ` (replace "example" with a real value).` : ".") +
        " Add more columns to narrow it, or _page and _limit to page through them.",
    });
  }
  return queries;
};
