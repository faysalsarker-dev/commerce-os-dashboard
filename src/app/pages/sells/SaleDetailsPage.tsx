import { ArrowLeft } from "lucide-react"
import { Link, useParams } from "react-router"
import { SaleDetailsView } from "@/components/modules/sell"
import { Button } from "@/components/ui/button"
import { PageContainer, PageHeader } from "@/components/shared/common"

export default function SaleDetailsPage() {
  const { invoiceNo } = useParams<{ invoiceNo: string }>()

  return (
    <PageContainer className="mx-auto max-w-7xl">
      <PageHeader
        title="Sale details"
        description={
          invoiceNo ? `Invoice ${invoiceNo}` : "Review sale information."
        }
        actions={
          <Button variant="outline">
            <Link to="/app/sell">
              <ArrowLeft />
              Back to sales
            </Link>
          </Button>
        }
      />
      {invoiceNo ? (
        <SaleDetailsView invoiceNo={invoiceNo} />
      ) : (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          The sale invoice number is missing from this URL.
        </div>
      )}
    </PageContainer>
  )
}
