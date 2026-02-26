import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Star, Eye } from 'lucide-react';
import { Product, ROUTE_PATHS, formatPrice } from '@/lib/index';
import { useCart } from '@/hooks/useCart';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();

  const detailPath = ROUTE_PATHS.PRODUCT_DETAIL.replace(':id', product.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="product-card group relative flex flex-col"
    >
      {/* Product Image Container */}
      <Link to={detailPath} className="relative aspect-square overflow-hidden bg-muted block">
        <img
          src={product.image}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </Link>

      
      {/* Product Info */}
      {/* Product Info */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2">
          <span className="category-badge">
            {product.category}
          </span>
        </div>

        <Link to={detailPath} className="mb-2 block">
          <h3 className="text-sm font-medium text-foreground hover:text-primary transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>
        
        <div className="mb-2">
          <span className="age-badge">
            Age: {product.ageRange}
          </span>
        </div>

        <div className="mt-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="price-tag">
              {formatPrice(product.price)}
            </span>
            <div className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              <span className="text-xs text-muted-foreground">{product.rating}</span>
            </div>
          </div>
          
          <button
            onClick={() => addItem(product)}
            className="btn-primary w-full text-sm"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </motion.div>
  );
}
