import { NextResponse } from "next/server";

type RouteContext = {
  params: {
    userId: string;
  };
};

const getBaseUrl = () => {
  const baseUrl = process.env.LINKEDIN_API_BASE_URL;

  if (!baseUrl) {
    throw new Error("Missing LINKEDIN_API_BASE_URL environment variable.");
  }

  return baseUrl.replace(/\/$/, "");
};

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    const response = await fetch(
      `${getBaseUrl()}/linkedin/status/${encodeURIComponent(params.userId)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error: data?.message || "Failed to fetch LinkedIn login status.",
        },
        { status: response.status },
      );
    }

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error while fetching LinkedIn login status.",
      },
      { status: 500 },
    );
  }
}
