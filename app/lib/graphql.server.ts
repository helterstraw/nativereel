type AdminClient = {
  graphql: (
    query: string,
    options?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

export async function adminGraphql<T>(
  admin: AdminClient,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const response = await admin.graphql(query, variables ? { variables } : undefined);
  const json = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };
  if (json.errors?.length) {
    throw new Error(json.errors.map((error) => error.message).join("; "));
  }
  if (!json.data) {
    throw new Error("Shopify GraphQL response contained no data.");
  }
  return json.data;
}

export const SHOP_CONTEXT_QUERY = `#graphql
  query NativeReelShopContext {
    shop {
      id
      myshopifyDomain
      plan {
        partnerDevelopment
      }
    }
    currentAppInstallation {
      id
      activeSubscriptions {
        id
        name
        status
        test
        trialDays
        currentPeriodEnd
      }
    }
  }
`;

export const FILES_QUERY = `#graphql
  query NativeReelVideos($cursor: String, $query: String) {
    files(first: 50, after: $cursor, query: $query) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        __typename
        ... on Video {
          id
          alt
          filename
          duration
          fileStatus
          preview {
            image {
              url
            }
          }
          originalSource {
            url
            mimeType
            format
            height
            width
          }
          sources {
            url
            mimeType
            format
            height
            width
          }
        }
        ... on ExternalVideo {
          id
          alt
          fileStatus
          host
          originUrl
          embedUrl
          preview {
            image {
              url
            }
          }
        }
        ... on Model3d {
          id
          alt
          filename
          fileStatus
          preview {
            image {
              url
            }
          }
        }
      }
    }
  }
`;

export const PRODUCT_MEDIA_QUERY = `#graphql
  query NativeReelProductMedia($cursor: String) {
    products(first: 50, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        media(first: 20) {
          nodes {
            __typename
            ... on Video {
              id
              alt
              filename
              duration
              fileStatus
              preview {
                image {
                  url
                }
              }
              originalSource {
                url
                mimeType
                format
                height
                width
              }
              sources {
                url
                mimeType
                format
                height
                width
              }
            }
            ... on ExternalVideo {
              id
              alt
              fileStatus
              host
              originUrl
              embedUrl
              preview {
                image {
                  url
                }
              }
            }
            ... on Model3d {
              id
              alt
              filename
              fileStatus
              preview {
                image {
                  url
                }
              }
            }
          }
        }
      }
    }
  }
`;

export const FILE_STATUS_QUERY = `#graphql
  query NativeReelFileStatus($id: ID!) {
    node(id: $id) {
      ... on Video {
        id
        alt
        filename
        duration
        fileStatus
        preview {
          image {
            url
          }
        }
        originalSource {
          url
          mimeType
          format
        }
        sources {
          url
          mimeType
          format
          height
          width
        }
      }
    }
  }
`;

export const STAGED_UPLOADS_MUTATION = `#graphql
  mutation NativeReelStagedUploads($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets {
        url
        resourceUrl
        parameters {
          name
          value
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const FILE_CREATE_MUTATION = `#graphql
  mutation NativeReelFileCreate($files: [FileCreateInput!]!) {
    fileCreate(files: $files) {
      files {
        id
        fileStatus
        alt
        ... on Video {
          filename
          duration
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const PRODUCTS_QUERY = `#graphql
  query NativeReelProducts($query: String) {
    products(first: 20, query: $query) {
      nodes {
        id
        title
        handle
        featuredMedia {
          preview {
            image {
              url
            }
          }
        }
        variants(first: 20) {
          nodes {
            id
            title
            price
          }
        }
      }
    }
  }
`;

export const COLLECTIONS_QUERY = `#graphql
  query NativeReelCollections($query: String) {
    collections(first: 20, query: $query) {
      nodes {
        id
        title
        handle
      }
    }
  }
`;

export const METAFIELDS_SET_MUTATION = `#graphql
  mutation NativeReelMetafieldsSet($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        id
        namespace
        key
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

export const APP_SUBSCRIPTION_CREATE = `#graphql
  mutation NativeReelSubscriptionCreate(
    $name: String!
    $lineItems: [AppSubscriptionLineItemInput!]!
    $returnUrl: URL!
    $trialDays: Int
    $test: Boolean
    $replacementBehavior: AppSubscriptionReplacementBehavior
  ) {
    appSubscriptionCreate(
      name: $name
      lineItems: $lineItems
      returnUrl: $returnUrl
      trialDays: $trialDays
      test: $test
      replacementBehavior: $replacementBehavior
    ) {
      confirmationUrl
      appSubscription {
        id
        status
        name
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export const APP_SUBSCRIPTION_CANCEL = `#graphql
  mutation NativeReelSubscriptionCancel($id: ID!) {
    appSubscriptionCancel(id: $id) {
      appSubscription {
        id
        status
      }
      userErrors {
        field
        message
      }
    }
  }
`;
