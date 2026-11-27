import { ProductDetailPage, productMetadata } from "@/components/product-detail-page";

type Props = { params: Promise<{ slug: string }> };
export const generateMetadata = productMetadata;

export default function Page(props: Props) {
  return <ProductDetailPage {...props} capsule="emparchadas" />;
}
