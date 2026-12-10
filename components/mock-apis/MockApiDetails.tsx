import { MockApi } from "@/components/types";
import { mockApiUrl } from "@/utils/mockApis";
import { CopyButton } from "./CopyButton";

const Copyable = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-sm text-gray-600">{label}</dt>
    <dd className="mt-1 flex items-center gap-2">
      <code className="min-w-0 flex-1 break-all rounded-md bg-gray-50 border border-gray-300 px-2 py-1 text-sm">
        {value}
      </code>
      <CopyButton label={label} value={value} />
    </dd>
  </div>
);

/** Everything needed to call a Mock API. */
export const MockApiDetails = ({ mockApi }: { mockApi: MockApi }) => (
  <dl className="space-y-3 min-w-0">
    <Copyable label="URL" value={mockApiUrl(mockApi)} />
    <Copyable label="API Key" value={mockApi.api_key} />
    <div>
      <dt className="text-sm text-gray-600">Columns</dt>
      <dd className="mt-1 flex flex-wrap gap-2 text-sm">
        {mockApi.columns.map(({ key, type }) => (
          <span
            key={key}
            className="break-all rounded-md border border-gray-300 px-2 py-0.5"
          >
            <code>{key}</code> <span className="text-gray-600">{type}</span>
          </span>
        ))}
      </dd>
    </div>
    <div>
      <dt className="text-sm text-gray-600">Allowed Domains</dt>
      <dd className="mt-1 break-words text-sm">
        {mockApi.allowed_domains.join(", ")}
      </dd>
    </div>
  </dl>
);
